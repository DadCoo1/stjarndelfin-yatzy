/* =====================================================================
   rbfly.js – Rackarberg i 3D: spelplanen som ett bord med Uppsala i mitten
   • Spelplanens rutor är en bild (samma rutor som i 2D) på en tjock skiva med träram.
   • Mitten är staden i skala 1:1 i meter (avstånden är ihoptryckta så att allt får plats):
     Domkyrkan (118,95 m lång, tornspiror 118,7 m, takryttare 79 m), Universitetshuset,
     Gustavianum, Fyrisån med broar, Uppsala slott på Kasåsen med de runda tornen,
     Vasaborgens ruiner, kvarteren öster om ån och Uppsala Konsert & Kongress –
     en spegelblank metallkristall som är kluven lodrätt och vågrätt.
   • Pjäserna, husen, hotellen, tärningarna och korthögarna är 3D-modeller som följer spelet.
   • Flygturen: mellan Domkyrkans torn, längs Fyrisån, runt slottet och Vasaborgen, längs Drottninggatan och
     Vaksalagatan, över järnvägen, genom passagen i UKK och upp i skyn. Sedan kan man snurra runt spelplanen med fingret.
   Använder WGL (worldgl.js). Medan vyn är öppen ersätter den bakgrundsvärlden.
   ===================================================================== */
'use strict';
const RBFLY = (() => {
  if (typeof WGL === 'undefined') return { ok: () => false, open() {} };
  const { Mesh, rng, V, C, SC } = WGL, PI = Math.PI;
  const ok = () => { try { return WGL.supported(); } catch (e) { return false; } };

  /* ---------- hjälpare för geometri ---------- */
  // fyrhörning/triangel som vänds så att normalen pekar åt `hint`
  function q(M, a, b, c, d, col, m, hint, s) { const n = V.cross(V.sub(b, a), V.sub(c, a)); if (hint && V.dot(n, hint) < 0) M.quad(a, d, c, b, col, m, s); else M.quad(a, b, c, d, col, m, s); }
  function t3(M, a, b, c, col, m, hint, s) { const n = V.cross(V.sub(b, a), V.sub(c, a)); if (hint && V.dot(n, hint) < 0) M.tri(a, c, b, col, m, s); else M.tri(a, b, c, col, m, s); }
  // platt skiva (fönster, urtavla) i ett plan med normal n
  function disc(M, c, n, r, col, m, seg) { seg = seg || 16; const up = Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], u = V.norm(V.cross(n, up)), w = V.cross(u, n);
    for (let i = 0; i < seg; i++) { const a0 = i / seg * PI * 2, a1 = (i + 1) / seg * PI * 2; t3(M, c, V.add(c, V.add(V.mul(u, Math.cos(a0) * r), V.mul(w, Math.sin(a0) * r))), V.add(c, V.add(V.mul(u, Math.cos(a1) * r), V.mul(w, Math.sin(a1) * r))), col, m, n); } }
  let RM = 0;                                                           // takens yta: 0 slät, 13 tegelpannor, 14 falsad plåt
  // sadeltak: nock längs x (alongX) eller z
  function gable(M, x0, x1, z0, z1, y, yr, col, alongX, o, wall) {
    o = o == null ? .8 : o;
    if (alongX) { const zc = (z0 + z1) / 2, A = [x0 - o, y, z0 - o], B = [x1 + o, y, z0 - o], Cc = [x1 + o, y, z1 + o], D = [x0 - o, y, z1 + o], R0 = [x0 - o, yr, zc], R1 = [x1 + o, yr, zc];
      q(M, A, B, R1, R0, col, RM, [0, 1, -1]); q(M, D, Cc, R1, R0, col, RM, [0, 1, 1]);
      if (wall) { t3(M, [x0, y, z0], [x0, y, z1], [x0, yr - .5, zc], wall, 0, [-1, 0, 0]); t3(M, [x1, y, z0], [x1, y, z1], [x1, yr - .5, zc], wall, 0, [1, 0, 0]); } }
    else { const xc = (x0 + x1) / 2, A = [x0 - o, y, z0 - o], B = [x0 - o, y, z1 + o], Cc = [x1 + o, y, z1 + o], D = [x1 + o, y, z0 - o], R0 = [xc, yr, z0 - o], R1 = [xc, yr, z1 + o];
      q(M, A, B, R1, R0, col, RM, [-1, 1, 0]); q(M, D, Cc, R1, R0, col, RM, [1, 1, 0]);
      if (wall) { t3(M, [x0, y, z0], [x1, y, z0], [xc, yr - .5, z0], wall, 0, [0, 0, -1]); t3(M, [x0, y, z1], [x1, y, z1], [xc, yr - .5, z1], wall, 0, [0, 0, 1]); } }
  }
  // valmat tak (pyramid över en rektangel)
  function hip(M, cx, cz, w, d, y, h, col) { const A = [cx - w / 2, y, cz - d / 2], B = [cx + w / 2, y, cz - d / 2], Cc = [cx + w / 2, y, cz + d / 2], D = [cx - w / 2, y, cz + d / 2], k = Math.min(w, d) / 2,
    R0 = w >= d ? [cx - w / 2 + k, y + h, cz] : [cx, y + h, cz - d / 2 + k], R1 = w >= d ? [cx + w / 2 - k, y + h, cz] : [cx, y + h, cz + d / 2 - k];
    if (w >= d) { q(M, A, B, R1, R0, col, RM, [0, 1, -1]); q(M, D, Cc, R1, R0, col, RM, [0, 1, 1]); t3(M, A, D, R0, col, RM, [-1, 1, 0]); t3(M, B, Cc, R1, col, RM, [1, 1, 0]); }
    else { q(M, A, D, R1, R0, col, RM, [-1, 1, 0]); q(M, B, Cc, R1, R0, col, RM, [1, 1, 0]); t3(M, A, B, R0, col, RM, [0, 1, -1]); t3(M, D, Cc, R1, col, RM, [0, 1, 1]); } }
  // spetsbågigt fönster på en vägg (normal n, tangent tg)
  function gwin(M, c, n, tg, w, h, col, m) { const P = (u, v) => V.add(V.add(c, V.mul(tg, u)), [0, v, 0]); const o = V.mul(n, .12);
    q(M, V.add(P(-w / 2, 0), o), V.add(P(w / 2, 0), o), V.add(P(w / 2, h), o), V.add(P(-w / 2, h), o), col, m, n); t3(M, V.add(P(-w / 2, h), o), V.add(P(w / 2, h), o), V.add(P(0, h + w * .75), o), col, m, n); }
  // åttkantig spira med fyra gavlar vid foten
  function spire(M, x, y, z, r, h, col, gables) {
    M.cone([x, y, z], h, r, col, 5, 3, 8);
    if (gables) for (let k = 0; k < 4; k++) { const a = k * PI / 2, dx = Math.cos(a), dz = Math.sin(a), tg = [-dz, 0, dx], b = [x + dx * r * .98, y, z + dz * r * .98], gw = r * .85, gh = r * 1.5;
      t3(M, V.add(b, V.mul(tg, -gw)), V.add(b, V.mul(tg, gw)), V.add(b, [0, gh, 0]), col, 5, [dx, 0, dz]);
      q(M, V.add(b, V.mul(tg, -gw)), V.add(b, [0, gh, 0]), [x + dx * r * .4, y + gh * 1.25, z + dz * r * .4], [x + dx * r * .3, y, z + dz * r * .3], col, 5, [dx - dz, 1, dz + dx]);
      q(M, V.add(b, V.mul(tg, gw)), V.add(b, [0, gh, 0]), [x + dx * r * .4, y + gh * 1.25, z + dz * r * .4], [x + dx * r * .3, y, z + dz * r * .3], col, 5, [dx + dz, 1, dz - dx]); }
  }

  /* ---------- hinder: lådor och (avsmalnande) cylindrar runt varje byggnadsdel ---------- */
  const OB = [];
  const obB = (x0, x1, y0, y1, z0, z1, n) => OB.push({ t: 'b', x0, x1, y0, y1, z0, z1, n });
  const obC = (x, z, y0, y1, r0, r1, n) => OB.push({ t: 'c', x, z, y0, y1, r0, r1, n });
  function inside(o, p, m) {
    if (o.t === 'b') return p[0] > o.x0 - m && p[0] < o.x1 + m && p[1] > o.y0 - m && p[1] < o.y1 + m && p[2] > o.z0 - m && p[2] < o.z1 + m;
    if (p[1] < o.y0 - m || p[1] > o.y1 + m) return false; const f = Math.max(0, Math.min(1, (p[1] - o.y0) / (o.y1 - o.y0))), r = o.r0 + (o.r1 - o.r0) * f;
    return Math.hypot(p[0] - o.x, p[2] - o.z) < r + m;
  }
  // knuffa ut en punkt ur alla hinder (kortaste vägen; aldrig neråt) och över marken
  function safe(p, m) {
    p = p.slice();
    for (let it = 0; it < 3; it++) { let moved = false;
      for (const o of OB) { if (!inside(o, p, m)) continue; moved = true;
        if (o.t === 'b') { const c = [[o.x0 - m - p[0], 0], [o.x1 + m - p[0], 0], [o.z0 - m - p[2], 2], [o.z1 + m - p[2], 2], [o.y1 + m - p[1], 1]]; c.sort((a, b) => Math.abs(a[0]) - Math.abs(b[0])); p[c[0][1]] += c[0][0]; }
        else { const d = Math.hypot(p[0] - o.x, p[2] - o.z) || .01, f = Math.max(0, Math.min(1, (p[1] - o.y0) / (o.y1 - o.y0))), r = o.r0 + (o.r1 - o.r0) * f + m, up = o.y1 + m - p[1];
          if (up < r - d) p[1] += up; else { p[0] = o.x + (p[0] - o.x) / d * r; p[2] = o.z + (p[2] - o.z) / d * r; } } }
      if (!moved) break; }
    const g = (Math.abs(p[0]) < 360 && Math.abs(p[2]) < 360 ? H(p[0], p[2]) : 2) + m + 2; if (p[1] < g) p[1] = g;
    return p;
  }

  /* ---------- landskapet i mitten ---------- */
  const RIV = z => 70 + 22 * Math.sin(z * .0065 + .6);                 // Fyrisåns mittlinje (x vid z)
  const RAIL = z => 188 + 30 * Math.sin(z * .0042 + .15);              // järnvägen: öster om ån och centrum, väster om UKK
  const AXIS = -24;                                                    // Drottninggatan–Nybron–Stora torget–Vaksalagatan (z)
  const POND = { x: 2, z: 256, a: 33, b: 19 };                         // Svandammen
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const HILL = (x, z) => 23 * Math.exp(-(((x + 165) / 82) ** 2) - (((z - 205) / 165) ** 4));   // Kasåsen: en mjuk ås i nord–sydlig riktning
  function H(x, z) {
    let h = 2 + HILL(x, z);
    const d = Math.abs(x - RIV(z)); h = h * sm(14.5, 15.5, d) + (-3.2) * (1 - sm(14.5, 15.5, d));      // åfåran med raka kajer (kajpromenaden täcker kanten)
    const pd = Math.hypot((x - POND.x) / POND.a, (z - POND.z) / POND.b); if (pd < 1.12) h = -1.6 + (h + 1.6) * sm(.93, 1.1, pd);
    const rd = Math.abs(x - RAIL(z)); if (rd < 48 && Math.abs(z - AXIS) < 10) h = h - 5.2 * (1 - (x < RAIL(z) ? sm(15, 46, rd) : sm(12, 23, rd))) * (1 - sm(7.6, 9.4, Math.abs(z - AXIS)));   // Vaksalagatan går under järnvägen
    const edge = Math.min(360 - Math.abs(x), 360 - Math.abs(z)); return 2 + (h - 2) * sm(4, 26, edge);
  }
  const paint = () => [[.6, .6, .6], 16, 0];                           // markens färger ligger i en målad karta (groundTex)

  /* ---------- stadsplanen: samma uppgifter används av husen, träden och den målade marken ---------- */
  const FL = 3.2;                                                       // våningshöjd
  let PLAN = null;
  function plan() {
    if (PLAN) return PLAN; const r = rng(23), P = PLAN = { houses: [], yards: [], trees: [], lawns: [], paths: [], ao: [] };
    // ett kvarter: hus längs alla fyra sidor runt en gård. a–d är hörnen (nv, no, so, sv)
    const kvarter = (a, b, c, d, o) => { o = o || {}; const dep = o.dep || 11.5, id = P.houses.length; P.yards.push([a, b, c, d]);
      const cx = (a[0] + b[0] + c[0] + d[0]) / 4, cz = (a[1] + b[1] + c[1] + d[1]) / 4;
      const side = (p, q, inset) => { let dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); if (L < 10) return; dx /= L; dz /= L; let nx = dz, nz = -dx; if ((p[0] + dx * L / 2 + nx - cx) ** 2 + (p[1] + dz * L / 2 + nz - cz) ** 2 < (p[0] + dx * L / 2 - cx) ** 2 + (p[1] + dz * L / 2 - cz) ** 2) { nx = -nx; nz = -nz; }
        let s = inset ? dep - .3 : 0; const e = L - (inset ? dep - .3 : 0); if (e - s < 9) return; const n = Math.max(1, Math.round((e - s) / 17)), cut = [s]; for (let i = 1; i < n; i++) cut.push(s + (e - s) * (i + (r() - .5) * .34) / n); cut.push(e);
        for (let i = 0; i < n; i++) { if (o.gap && r() < o.gap) continue; const m = (cut[i] + cut[i + 1]) / 2, w = cut[i + 1] - cut[i], lo = o.lo || 3, hi = o.hi || 5, mod = r() < (o.mod || .1);
          P.houses.push({ x: p[0] + dx * m - nx * dep / 2, z: p[1] + dz * m - nz * dep / 2, t: [dx, dz], n: [nx, nz], w, d: dep, fl: lo + Math.floor(r() * (hi - lo + 1)), ci: mod ? [6, 3][Math.floor(r() * 2)] : [0, 0, 1, 2, 3, 4, 5, 5, 7][Math.floor(r() * 9)], roof: mod ? 3 : [0, 0, 0, 1, 1, 2][Math.floor(r() * 6)], sd: 1 + Math.floor(r() * 90), k: r() }); } };
      side(a, b, false); side(d, c, false); side(a, d, true); side(b, c, true);
      const w = Math.abs(b[0] - a[0]), h = Math.abs(d[1] - a[1]); if (w > 44 && h > 40) for (let i = 0; i < 2; i++) P.trees.push([cx + (r() - .5) * (w - 36), cz + (r() - .5) * (h - 34), 8 + r() * 3, i]); return id; };
    const rect = (x0, x1, z0, z1, o) => kvarter([x0, z0], [x1, z0], [x1, z1], [x0, z1], o);
    // centrum mellan ån och järnvägen: Östra Ågatan i väster, Kungsgatan längs spåren
    const mid = (z0, z1, o) => kvarter([RIV(z0) + 35, z0], [RAIL(z0) - 24, z0], [RAIL(z1) - 24, z1], [RIV(z1) + 35, z1], o);
    mid(-344, -292); mid(-280, -226); mid(-214, -160); mid(-148, -94); mid(-82, -38, { hi: 4 }); mid(26, 62, { hi: 4 }); mid(122, 176); mid(188, 242); mid(256, 308); mid(318, 346, { hi: 4 });
    // öster om järnvägen
    const ost = (z0, z1, k) => { const w0 = RAIL((z0 + z1) / 2) + 17, w1 = 345, m = w0 + (w1 - w0) * k; rect(w0, m - 5, z0, z1, { mod: .3 }); rect(m + 5, w1, z0, z1, { mod: .25 }); };
    ost(-344, -290, .5); ost(-278, -224, .5); ost(-212, -158, .5); ost(-146, -94, .5); ost(116, 166, .5); ost(178, 252, .5);
    rect(302, 345, 8, 54, { mod: .5 }); rect(302, 345, 64, 104, { mod: .5 });
    // väster om ån: Luthagen, kvarteren norr om Domkyrkan, Fjärdingen kring Drottninggatan
    rect(-345, -272, -232, -180, { hi: 4 }); rect(-345, -272, -168, -116, { hi: 4 }); rect(-345, -272, -104, -52, { hi: 4 }); rect(-345, -272, -40, 12, { hi: 4 }); rect(-345, -278, 24, 74, { hi: 4 });
    rect(-226, -166, -344, -292, { hi: 4 }); rect(-154, -92, -344, -292); rect(-80, -2 - 20, -344, -292); rect(-226, -166, -280, -226, { hi: 4 }); rect(-154, -92, -280, -226); rect(-80, 8, -280, -226);
    rect(-184, -124, -84, -40, { hi: 4 }); rect(-26, 34, -108, -40, { hi: 4, lo: 2 });
    rect(-196, -134, -8, 36, { hi: 4 }); rect(-122, -62, -8, 36, { hi: 4 }); rect(-50, 46, -8, 34, { hi: 4 });
    rect(-26, 56, 48, 94, { hi: 3, lo: 2 }); rect(-22, 66, 106, 152, { hi: 3, lo: 2 }); rect(-16, 70, 164, 206, { hi: 3, lo: 2 });
    // grönt: [mittpunkt, halva måtten] och gångar
    P.lawns.push([-186, -150, 22, 40, 12], [-93, -80, 42, 27, 10], [141, 92, 15, 17, 5], [-302, 190, 40, 72, 3], [-18, 262, 62, 50, 20], [-50, 330, 120, 22, 10], [322, -146 + 60 + 7, 0, 0, 0]);
    // träd: rader längs ån, parkerna, Kasåsen
    const T = (x, z, h, k) => P.trees.push([x, z, h, k == null ? Math.floor(r() * 3) : k]);
    for (let z = -338; z <= 338; z += 15) for (const sd of [-1, 1]) { const x = RIV(z) + sd * 29.5; if ([-262, -150, AXIS, 92, 262].some(b => Math.abs(z - b) < 13)) continue; if (sd < 0 && z > 205 && z < 300) continue; T(x + (r() - .5), z + (r() - .5) * 3, 8.5 + r() * 2.5, 0); }
    for (let i = 0; i < 9; i++) for (const sd of [-1, 1]) T(-186 + sd * 19, -186 + i * 9, 10 + r() * 3, 2);                       // Universitetsparken
    for (const [x, z] of [[-128, -58], [-126, -74], [-128, -92], [-116, -102], [-98, -104], [-72, -104], [-55, -101], [-54, -58], [-72, -55], [-100, -55]]) T(x, z, 11 + r() * 4, 2);   // Odinslund
    for (const [x, z] of [[130, 80], [131, 92], [130, 104], [142, 79], [142, 105], [153, 80], [153, 104]]) T(x, z, 8 + r() * 2, 1);                                                    // Järnvägsparken
    for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2 + r() * .2, k = 1.35 + r() * .5, x = POND.x + Math.cos(a) * POND.a * k, z = POND.z + Math.sin(a) * POND.b * k * 1.25; if (Math.abs(x - 24) < 19 && Math.abs(z - 221) < 13 || x > RIV(z) - 27 || z < 210) continue; T(x, z, 9 + r() * 4, i % 3); }  // Svandammen
    for (let i = 0; i < 22; i++) T(-160 + i * 10.4 + r() * 4, 322 + r() * 22, 9 + r() * 4);                                      // Stadsparken
    for (let i = 0; i < 8; i++) T(299, -70 + i * 9, 6.5, 1);                                                                      // Vaksala torg
    for (let i = 0; i < 130; i++) { const x = -300 + r() * 235, z = 44 + r() * 300; if (HILL(x, z) < 3.4) continue; if (x < -262 && z > 112 && z < 268) continue;
      if ((Math.abs(x - CAS[0]) < 27 && z > CAS[1] - 26 && z < CAS[2] + 30) || (x < CAS[0] && x > CAS[0] - 62 && z > CAS[2] - 22 && z < CAS[2] + 10) || (Math.abs(x + 218) < 32 && Math.abs(z - 322) < 26) || (x < CAS[0] && x > CAS[0] - 92 && Math.abs(z - 190) < 26)) continue;
      if (P.houses.some(h => Math.hypot(h.x - x, h.z - z) < 13)) continue; T(x, z, 9 + r() * 5); }
    P.ao.push([-101, 6, -165, -135], [-45, -31, -173, -127], [-101, -84, -170, -130], [-254, -214, -194, -106], [-165, -135, -197, -179], [-176, -154, 120, 285], [-220, -174, 270, 288], [216, 288, -76, -4], [-249, -223, -54, 6], [-111, -69, -87, -73], [12, 36, 216, 228], [162, 176, 65, 119]);
    return P;
  }
  // marken målas som en karta: gator, trottoarer, torg, gräs, grusgångar, spårområde och mjuka skuggor intill husen
  let gTex = null;
  function groundTex() {
    if (gTex) return gTex; const P = plan(), S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), k = S / 720; c.setTransform(k, 0, 0, k, S / 2, S / 2); c.lineCap = 'round'; c.lineJoin = 'round';
    const line = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); c.stroke(); };
    const poly = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); c.closePath(); c.fill(); };
    const rr = (x, z, a, b, q, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - a + q, z - b); c.arcTo(x + a, z - b, x + a, z + b, q); c.arcTo(x + a, z + b, x - a, z + b, q); c.arcTo(x - a, z + b, x - a, z - b, q); c.arcTo(x - a, z - b, x + a, z - b, q); c.closePath(); c.fill(); };
    const curve = (f, off) => { const o = []; for (let z = -362; z <= 362; z += 6) o.push([f(z) + off, z]); return o; };
    const r = rng(5), PAVE = '#a19a8e', ROAD = '#6b6866', GRASS = '#6f8a4a', GRAVEL = '#b8a685';
    c.fillStyle = PAVE; c.fillRect(-360, -360, 720, 720);
    // Kasåsen: gräs som tonar ut nedåt
    c.save(); c.translate(-165, 205); c.scale(1, 1.62); const g = c.createRadialGradient(0, 0, 60, 0, 0, 122); g.addColorStop(0, '#6a8645'); g.addColorStop(.78, '#6f8a4a'); g.addColorStop(1, 'rgba(111,138,74,0)'); c.fillStyle = g; c.fillRect(-140, -110, 280, 220); c.restore();
    for (const [x, z, a, b, q] of P.lawns) if (a) rr(x, z, a, b, q, GRASS);
    for (let i = 0; i < 900; i++) { const x = -300 + r() * 320, z = -110 + r() * 460; if (HILL(x, z) < 3) continue; c.fillStyle = r() < .5 ? 'rgba(50,72,30,.10)' : 'rgba(170,185,110,.10)'; c.beginPath(); c.arc(x, z, 3 + r() * 8, 0, 7); c.fill(); }
    // gator
    const NS = [[[-266, -360], [-266, 100]], [[-240, -290], [-240, -200]], [[-160, -350], [-160, -200], [-196, -196]], [[-86, -350], [-86, -200]], [[-128, -24], [-128, 40]], [[-56, -24], [-56, 40]], [[-32, -200], [-32, 215]]];
    const roads = [[curve(RIV, 33.5), 7], [curve(RIV, -33.5), 7], [curve(RAIL, -18), 9], [curve(RAIL, 13), 6], [[[-350, -200], [40, -200]], 9], [[[-350, -286], [40, -286]], 9], [[[-272, -110], [-110, -110]], 7], [[[-350, -46], [-266, -46]], 8], [[[-350, 18], [-266, 18]], 8], [[[-40, 41], [58, 41]], 7], [[[-30, 100], [66, 100]], 7], [[[-26, 158], [70, 158]], 7], [[[-30, 211], [76, 211]], 7],
      [[[255, -350], [255, -86]], 9], [[[288, 112], [288, 258]], 8], [[[205, 110], [352, 110]], 8], [[[205, 172], [352, 172]], 8], [[[190, -86], [352, -86]], 10], [[[290, 2], [352, 2]], 9], [[[350, -90], [350, 110]], 8], [[[298, 58], [352, 58]], 7]];
    for (const p of NS) roads.push([p, 8]);
    for (const z of [-286, -220, -154, -88, 20, 67, 116, 182, 249, 313]) roads.push([[[RIV(z) + 30, z], [RAIL(z) - 16, z]], 8]); for (const z of [-284, -218, -152]) roads.push([[[RAIL(z) + 12, z], [352, z]], 9]);
    const ax = [[-202, AXIS], [RAIL(AXIS) + 24, AXIS]];
    for (const [p, w] of roads) line(p, w + .9, '#c3bcae'); line(ax, 13.6, '#c3bcae'); for (const [p, w] of roads) line(p, w, ROAD); line(ax, 11, ROAD);
    c.setLineDash([3, 4]); c.lineCap = 'butt'; for (const [p, w] of roads) if (w > 7.5) line(p, .3, 'rgba(255,250,235,.55)'); line(ax, .32, 'rgba(255,250,235,.6)'); c.setLineDash([]);
    // övergångsställen
    for (const x of [RIV(AXIS) - 38, RIV(AXIS) + 38, 121, 160, -56, -128]) for (let i = -4; i <= 4; i++) { c.fillStyle = 'rgba(255,252,240,.75)'; c.fillRect(x, AXIS + i * 1.15 - .3, 3, .6); }
    // torgen: Stora torget, Vaksala torg och Domkyrkoplan i sten med ränder
    const square = (x0, x1, z0, z1, st) => { c.fillStyle = '#b5a899'; c.fillRect(x0, z0, x1 - x0, z1 - z0); c.strokeStyle = 'rgba(120,92,80,.38)'; c.lineWidth = .7; c.beginPath(); for (let x = x0; x <= x1 + .01; x += st) { c.moveTo(x, z0); c.lineTo(x, z1); } for (let z = z0; z <= z1 + .01; z += st) { c.moveTo(x0, z); c.lineTo(x1, z); } c.stroke(); };
    square(118, 162, -14, 14, 5.5); square(292, 344, -76, -6, 7); square(206, 215, -76, -4, 4.5); square(-128, -100, -178, -124, 5); square(24, 36, -172, -128, 4);
    // grusgångar och slottsbacken
    line([[-165, 96], [-150, 60], [-142, 36]], 7, GRAVEL); line([[-140, 118], [-138, 200], [-142, 290], [-165, 316], [-200, 300]], 7, GRAVEL); line([[-186, -186], [-186, -112]], 5, GRAVEL); line([[-212, -150], [-126, -150]], 6, GRAVEL); line([[-128, -80], [-100, -80]], 3, GRAVEL); line([[-100, -106], [-100, -54]], 3, GRAVEL);
    line([[126, 92], [158, 92]], 4.5, GRAVEL); line([[141, 76], [141, 108]], 2.6, GRAVEL); c.strokeStyle = GRAVEL; c.lineWidth = 4; c.beginPath(); c.ellipse(POND.x, POND.z, POND.a + 7, POND.b + 7, 0, 0, 7); c.stroke(); line([[-60, 300], [0, 312], [60, 300]], 4, GRAVEL); line([[-160, 334], [60, 334]], 3.5, GRAVEL);
    // Botaniska trädgården: barockträdgårdens raka gångar
    for (const z of [122, 156, 190, 224, 258]) line([[-341, z], [-263, z]], z === 190 ? 8 : 3.4, GRAVEL); for (const x of [-340, -302, -264]) line([[x, 122], [x, 258]], 3.4, GRAVEL); line([[-262, 190], [-222, 190]], 7, GRAVEL);
    // järnvägen: grusbädd
    line(curve(RAIL, 0), 24, '#7a6c60'); for (const o of [-8.2, -3.7, 3.7, 8.2]) { line(curve(RAIL, o), 3.6, '#66594f'); line(curve(RAIL, o), 2.5, '#5a4e46'); }
    // ån, dammen och kajerna
    line(curve(RIV, 0), 26, '#4b463e'); c.fillStyle = '#47433a'; c.beginPath(); c.ellipse(POND.x, POND.z, POND.a, POND.b, 0, 0, 7); c.fill();
    // gårdar
    for (const [a, b, q, d] of P.yards) { const m = [(a[0] + b[0] + q[0] + d[0]) / 4, (a[1] + b[1] + q[1] + d[1]) / 4], f = .62; poly([a, b, q, d].map(p => [m[0] + (p[0] - m[0]) * f, m[1] + (p[1] - m[1]) * f]), '#8d8676'); poly([a, b, q, d].map(p => [m[0] + (p[0] - m[0]) * .42, m[1] + (p[1] - m[1]) * .36]), '#77884f'); }
    // mjuka skuggor där hus och träd möter marken
    for (const [w, al] of [[15, .05], [9.5, .07], [5, .10], [2, .14]]) { c.strokeStyle = c.fillStyle = `rgba(28,22,34,${al})`; c.lineWidth = w;
      for (const h of P.houses) { const a = h.w / 2, b = h.d / 2, q = (u, v) => [h.x + h.t[0] * u + h.n[0] * v, h.z + h.t[1] * u + h.n[1] * v]; c.beginPath(); [q(-a, -b), q(a, -b), q(a, b), q(-a, b)].forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); c.closePath(); c.stroke(); }
      for (const [x0, x1, z0, z1] of P.ao) c.strokeRect(x0, z0, x1 - x0, z1 - z0); }
    for (const [x, z, h] of P.trees) for (const f of [.42, .28, .15]) { c.fillStyle = 'rgba(28,26,30,.11)'; c.beginPath(); c.arc(x, z, h * f, 0, 7); c.fill(); }
    for (let i = 0; i < 9000; i++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.045)' : 'rgba(255,245,225,.05)'; const w = .5 + r() * 2.6; c.fillRect(-360 + r() * 720, -360 + r() * 720, w, w * (.4 + r())); }
    return gTex = cv;
  }


  // kaja: svart kropp, grå nacke, ljust öga; vingarna slår eller glider (f = vingvinkel). Lite större än i verkligheten så att de syns.
  function jackdaw(D, p, yaw, f, s) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), R = (x, y, z) => [p[0] + (x * cy - z * sy) * s, p[1] + y * s, p[2] + (x * sy + z * cy) * s];
    D.ellip(R(0, 0, 0), [.34 * s, .12 * s, .13 * s], '#141518', 5, 0, 5, v => [v[0] * cy - v[2] * sy, v[1], v[0] * sy + v[2] * cy]);
    D.sphere(R(.36, .05, 0), .11 * s, '#7b7f86', 0, 0, 5); D.sphere(R(.43, .08, 0), .08 * s, '#121316', 5, 0, 4);
    D.tube(R(.48, .07, 0), R(.58, .05, 0), .03 * s, .005 * s, '#0a0a0a', 0, 0, 4);
    for (const sd of [-1, 1]) { D.sphere(R(.47, .1, sd * .05), .022 * s, '#dfe6ec', 0, 0, 3);
      const sh = R(.06, .03, sd * .1), ca = Math.cos(f), sa = Math.sin(f), mid = R(.02, .03 + sa * .38, sd * (.1 + ca * .38)), tip = R(-.12, .03 + Math.sin(f * 1.25) * .72, sd * (.1 + Math.cos(f * 1.25) * .72));
      t3(D, sh, R(-.16, .03, sd * .1), mid, '#18191c', 0, [0, 1, 0]); t3(D, mid, R(-.16, .03, sd * .1), tip, '#101113', 0, [0, 1, 0]); t3(D, sh, mid, tip, '#18191c', 0, [0, 1, 0]); }
    t3(D, R(-.3, 0, -.09), R(-.3, 0, .09), R(-.55, -.02, 0), '#121316', 0, [0, 1, 0]);
  }
  // kajornas läten: korta, höga "kja" (bara när ljudet är på och flygturen sveper förbi slottet)
  let lastKja = 0;
  function kja() { try { if (typeof tone !== 'function') return; const f = 980 + Math.random() * 260; tone(f, .07, 'square', .025); tone(f * .82, .09, 'square', .02, .07); } catch (e) {} }

  // forsskum: [z där det börjar, antal flockar, bredd]
  const FOAM = [[-112, 90, 26], [236, 100, 26]];

  /* ---------- byggnader ---------- */
  // färger efter foton: rött tegel med ljusa stenband, nästan svarta kopparspiror med guldstjärnor, mörkgrå tak, små ärggröna avtäckningar
  const BRICK = '#a05e49', BRICK2 = '#a96a52', STONE = '#dccfb0', DARK = '#26312e', ROOF = '#3a3e45', CU = '#5fa894', CU2 = '#549a86', GLASS = '#3d3050', GOLD = '#e7c35a';
  function cathedral(M, cx, cz, y0) {
    const X = x => cx + x, Z = z => cz + z; RM = 14;
    // långhus x -44,5…20 och kor 20…46: mittskepp 13 m brett (väggar 28 m), sidoskepp 16 m höga
    M.box(X(.75), y0, Z(0), 90.5, 28, 13, BRICK, 12, 1);
    for (const s of [-1, 1]) M.box(X(.75), y0, Z(s * 10.5), 90.5, 16, 8, BRICK2, 12, 2);
    M.box(X(.75), y0 + 27.2, Z(0), 91, .9, 13.6, STONE, 0, 1);                          // takfoten
    gable(M, X(-44.5), X(46), Z(-6.5), Z(6.5), y0 + 28, y0 + 45, ROOF, true, .6);
    for (const s of [-1, 1]) q(M, [X(-44.5), y0 + 16, Z(s * 14.6)], [X(46), y0 + 16, Z(s * 14.6)], [X(46), y0 + 22, Z(s * 6.5)], [X(-44.5), y0 + 22, Z(s * 6.5)], ROOF, 14, [0, 1, s]);
    // tvärskepp med rosfönster i norr och "Stora glas" i söder
    M.box(X(2), y0, Z(0), 14, 28, 45, BRICK, 12, 3); gable(M, X(-5), X(9), Z(-22.5), Z(22.5), y0 + 28, y0 + 45, ROOF, false, .6, BRICK);
    rose(M, [X(2), y0 + 31, Z(-22.6)], [0, 0, -1], 3.7);
    gwin(M, [X(2), y0 + 9, Z(22.6)], [0, 0, 1], [1, 0, 0], 6, 14, GLASS, 2);
    // koret: halv åttkant med kapellkrans
    const apse = 8; for (let k = 0; k < apse; k++) { const a0 = -PI / 2 + k / apse * PI, a1 = -PI / 2 + (k + 1) / apse * PI, p0 = [X(46) + Math.cos(a0) * 6.5, y0, Z(0) + Math.sin(a0) * 6.5], p1 = [X(46) + Math.cos(a1) * 6.5, y0, Z(0) + Math.sin(a1) * 6.5], n = [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)];
      q(M, p0, p1, V.add(p1, [0, 28, 0]), V.add(p0, [0, 28, 0]), BRICK, 12, n); t3(M, V.add(p0, [0, 28, 0]), V.add(p1, [0, 28, 0]), [X(46), y0 + 45, Z(0)], ROOF, 14, [n[0], 1, n[2]]);
      gwin(M, [(p0[0] + p1[0]) / 2, y0 + 16, (p0[2] + p1[2]) / 2], n, V.norm(V.sub(p1, p0)), 1.6, 9, GLASS, 2);
      const r2 = 14.5, c0 = [X(46) + Math.cos(a0) * r2, y0, Z(0) + Math.sin(a0) * r2], c1 = [X(46) + Math.cos(a1) * r2, y0, Z(0) + Math.sin(a1) * r2];
      q(M, c0, c1, V.add(c1, [0, 14, 0]), V.add(c0, [0, 14, 0]), BRICK2, 12, n); q(M, V.add(c0, [0, 14, 0]), V.add(c1, [0, 14, 0]), V.add(p1, [0, 19, 0]), V.add(p0, [0, 19, 0]), ROOF, 14, [n[0], 1, n[2]]); }
    // strävpelare med ärggröna avtäckningar och strävbågar längs sidorna (tätt, som på fotona)
    for (let x = -40; x <= 42; x += 8.2) { if (Math.abs(x - 2) < 9) continue; for (const s of [-1, 1]) {
      M.box(X(x), y0, Z(s * 16.2), 2.2, 21, 2.6, BRICK2, 12, 4); M.box(X(x), y0 + 13, Z(s * 16.2), 2.5, .5, 2.9, STONE, 0, 4); M.cone([X(x), y0 + 21, Z(s * 16.2)], 4.5, 1.3, CU, 5, 4, 4);
      M.tube([X(x), y0 + 19.5, Z(s * 15.4)], [X(x), y0 + 25.5, Z(s * 6.9)], .7, .6, BRICK2, 12, 0, 5); M.tube([X(x), y0 + 20.4, Z(s * 15.4)], [X(x), y0 + 26.4, Z(s * 6.9)], .35, .3, CU2, 0, 0, 4);
      gwin(M, [X(x + 4.1), y0 + 4, Z(s * 14.6)], [0, 0, s], [1, 0, 0], 2.6, 8.5, GLASS, 2); gwin(M, [X(x + 4.1), y0 + 18.5, Z(s * 6.5)], [0, 0, s], [1, 0, 0], 2.4, 6.5, GLASS, 2); } }
    // takryttaren (79 m): mörk, med en öppen lanternin
    M.box(X(2), y0 + 41, Z(0), 4.4, 6, 4.4, DARK, 5, 5); for (const [dx, dz] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) M.tube([X(2) + dx, y0 + 47, Z(0) + dz], [X(2) + dx, y0 + 53, Z(0) + dz], .35, .35, DARK, 5, 0, 5);
    M.tube([X(2), y0 + 47, Z(0)], [X(2), y0 + 53, Z(0)], 1.2, 1.2, '#ffcf8a', 2, 0, 6); spire(M, X(2), y0 + 53, Z(0), 2.8, 77 - 53, DARK, true); cross(M, X(2), y0 + 77, Z(0), 2.2);
    obB(X(-44.5), X(61), y0, y0 + 47, Z(-16.6), Z(16.6), 'kyrkan'); obB(X(-5.8), X(9.8), y0, y0 + 47, Z(-23.2), Z(23.2), 'tvärskeppet');
    obC(X(2), Z(0), y0 + 40, y0 + 80, 3.4, .5, 'takryttaren'); obB(X(-59.6), X(-50.4), y0, y0 + 50, Z(-4.2), Z(4.2), 'västfasaden');
    // västfasaden mellan tornen: portal med vit gavel, rosfönster (7,5 m), arkadgalleri och liten gavel med treklöver
    M.box(X(-55), y0, Z(0), 9, 44, 8.2, BRICK, 12, 7);
    t3(M, [X(-59.5), y0 + 44, Z(-4.1)], [X(-59.5), y0 + 44, Z(4.1)], [X(-59.5), y0 + 50, Z(0)], BRICK, 12, [-1, 0, 0]); disc(M, [X(-59.65), y0 + 46.3, Z(0)], [-1, 0, 0], 1.2, STONE, 0, 12);
    q(M, [X(-59.5), y0 + 44, Z(-4.1)], [X(-50.5), y0 + 44, Z(-4.1)], [X(-50.5), y0 + 50, Z(0)], [X(-59.5), y0 + 50, Z(0)], ROOF, 14, [0, 1, -1]); q(M, [X(-59.5), y0 + 44, Z(4.1)], [X(-50.5), y0 + 44, Z(4.1)], [X(-50.5), y0 + 50, Z(0)], [X(-59.5), y0 + 50, Z(0)], ROOF, 14, [0, 1, 1]);
    rose(M, [X(-59.65), y0 + 26, Z(0)], [-1, 0, 0], 3.75);
    for (let k = -2; k <= 2; k++) gwin(M, [X(-59.6), y0 + 35, Z(k * 1.5)], [-1, 0, 0], [0, 0, 1], 1.1, 4.2, STONE, 0);      // arkadgalleriet
    M.box(X(-59.4), y0 + 34.6, Z(0), .5, .6, 8.2, STONE, 0, 7);
    gwin(M, [X(-59.6), y0, Z(0)], [-1, 0, 0], [0, 0, 1], 4.2, 9, '#2a1a14', 0);
    t3(M, [X(-59.8), y0 + 9, Z(-3.4)], [X(-59.8), y0 + 9, Z(3.4)], [X(-59.8), y0 + 17, Z(0)], STONE, 0, [-1, 0, 0]);        // portalens vita gavel
    // västtornen: 15 × 14 m murverk till 62 m med stenband, ljudöppningar, urtavla, mörka spiror med guldstjärnor till 118,7 m
    for (const s of [-1, 1]) { const tz = Z(s * 11.1), tx = X(-52);
      M.box(tx, y0, tz, 15, 62, 14, BRICK, 12, 8 + s); obB(tx - 8.9, tx + 8.9, y0, y0 + 69.5, tz - 8.4, tz + 8.4, 'tornet'); obC(tx, tz, y0 + 62, y0 + 123, 7.6, .4, 'spiran');
      for (const yb of [14, 30, 41, 51]) M.box(tx, y0 + yb, tz, 15.5, .7, 14.5, STONE, 0, 12);
      for (const [dx, dz] of [[-7.5, -7], [7.5, -7], [-7.5, 7], [7.5, 7]]) { M.box(tx + dx, y0, tz + dz, 2.6, 46, 2.6, BRICK2, 12, 9); for (const yb of [16, 31, 46]) M.cone([tx + dx, y0 + yb, tz + dz], 1.2, 1.7, CU, 5, 9, 4);
        M.box(tx + dx, y0 + 46, tz + dz, 1.8, 12, 1.8, BRICK2, 12, 9); M.cone([tx + dx, y0 + 62.5, tz + dz], 7, 1.1, DARK, 5, 9, 4); }
      for (const [n, tg, off] of [[[-1, 0, 0], [0, 0, 1], -7.5], [[0, 0, s], [1, 0, 0], 7], [[1, 0, 0], [0, 0, 1], 7.5]]) { const base = n[0] ? [tx + off, 0, tz] : [tx, 0, tz + s * off];
        gwin(M, [base[0] - tg[0] * 2.2, y0 + 43, base[2] - tg[2] * 2.2], n, tg, 1.8, 7.5, '#1b120e', 0); gwin(M, [base[0] + tg[0] * 2.2, y0 + 43, base[2] + tg[2] * 2.2], n, tg, 1.8, 7.5, '#1b120e', 0);
        gwin(M, [base[0], y0 + 32, base[2]], n, tg, 2, 6.5, GLASS, 2);
        if (s < 0 && !n[2]) { disc(M, [base[0] + n[0] * .15, y0 + 56, base[2] + n[2] * .15], n, 1.35, GOLD, 5, 16); disc(M, [base[0] + n[0] * .2, y0 + 56, base[2] + n[2] * .2], n, .9, '#1b2a3a', 0, 12); } }
      M.box(tx, y0 + 62, tz, 15.6, 1.2, 14.6, STONE, 0, 10);
      spire(M, tx, y0 + 62.5, tz, 6.6, 118.7 - 62.5 - 2.5, DARK, true);
      // guldstjärnorna i rader på spirans åtta sidor
      for (let row = 0; row < 6; row++) { const yy = 72 + row * 7.5, rr = 6.6 * (1 - (yy - 62.5) / 53.7); if (rr < .8) continue;
        for (let k = 0; k < 8; k++) { if ((k + row) % 2) continue; const a = (k + .5) / 8 * PI * 2, n = [Math.cos(a), .25, Math.sin(a)]; disc(M, [tx + Math.cos(a) * rr * .93, y0 + yy, tz + Math.sin(a) * rr * .93], V.norm(n), .45, GOLD, 2, 5); } }
      cross(M, tx, y0 + 116, tz, 4.4); }
    RM = 0;
  }
  // rosfönster: mörkt glas, vit spröjsning i ekrar och ring
  function rose(M, c, n, r) { disc(M, V.add(c, V.mul(n, .1)), n, r, GLASS, 2, 24); disc(M, c, n, r * 1.18, STONE, 0, 24);
    const up = [0, 1, 0], tg = V.norm(V.cross(n, up));
    for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2, d = V.add(V.mul(tg, Math.cos(a)), V.mul(up, Math.sin(a))); M.tube(V.add(c, V.mul(n, .2)), V.add(V.add(c, V.mul(n, .2)), V.mul(d, r)), .12, .12, STONE, 0, 0, 3); }
    disc(M, V.add(c, V.mul(n, .25)), n, r * .25, STONE, 0, 12); }
  // smitt kors i toppen
  function cross(M, x, y, z, h) { M.tube([x, y, z], [x, y + h, z], .18, .18, '#2b2b2b', 5, 0, 4); M.tube([x - h * .3, y + h * .68, z], [x + h * .3, y + h * .68, z], .14, .14, '#2b2b2b', 5, 0, 4); M.tube([x, y + h * .68, z - h * .3], [x, y + h * .68, z + h * .3], .14, .14, '#2b2b2b', 5, 0, 4); M.sphere([x, y + h * .68, z], .35, GOLD, 5, 0, 5); }
  function universitet(M, cx, cz, y0) {   // nyrenässans, 1887: ljus fasad, skifferblått tak, mittparti med kolonner mot öster
    const F = '#efe3c4', R = '#4b5563'; obB(cx - 15.8, cx + 24, y0, y0 + 33, cz - 44, cz + 44, 'universitetshuset');
    bld(M, cx - 15, cx + 15, cz - 43, cz + 43, 4, 9, 21, { fh: 5, bay: 3.6, noroof: true }); RM = 14; hip(M, cx, cz, 31.6, 87.6, y0 + 20.3, 8, R);
    bld(M, cx - 11, cx + 19, cz - 13, cz + 13, 4, 9, 25, { fh: 6.25, bay: 4.3, noroof: true }); gable(M, cx - 11, cx + 19, cz - 13, cz + 13, y0 + 25.3, y0 + 32, R, true, .6, F); RM = 0;
    for (let k = -2; k <= 2; k++) M.tube([cx + 20.5, y0 + 2, cz + k * 4.2], [cx + 20.5, y0 + 16, cz + k * 4.2], .75, .65, '#e2d4b0', 0, 0, 8);
    M.box(cx + 20.5, y0 + 16, cz, 2.4, 2.4, 21, F, 0, 23); t3(M, [cx + 21.7, y0 + 18.4, cz - 10.5], [cx + 21.7, y0 + 18.4, cz + 10.5], [cx + 21.7, y0 + 24, cz], '#e9dcbd', 0, [1, 0, 0]);
    M.box(cx + 21, y0, cz, 6, 2, 24, '#c8bfa8', 0, 24);   // trappan
  }
  function gustavianum(M, cx, cz, y0) {   // 1600-talshuset med den åttkantiga ärggröna kupolen och lanterninen (ljus fasad, svart tak)
    obB(cx - 15.4, cx + 15.4, y0, y0 + 38, cz - 9.4, cz + 9.4, 'gustavianum'); bld(M, cx - 15, cx + 15, cz - 9, cz + 9, 4, 9, 31, { fh: 4, bay: 3, noroof: true }); RM = 14; hip(M, cx, cz, 31, 19, y0 + 16.2, 6, '#2f3237'); RM = 0;
    const r = 5.2; M.tube([cx, y0 + 19, cz], [cx, y0 + 24, cz], r, r, '#2f3237', 5, 0, 8); M.tube([cx, y0 + 23.6, cz], [cx, y0 + 24.4, cz], r + .5, r + .5, CU2, 5, 0, 8);
    M.ellip([cx, y0 + 24.4, cz], [r * 1.12, 6.6, r * 1.12], CU, 5, 32, 8); M.tube([cx, y0 + 30.6, cz], [cx, y0 + 33.5, cz], 1.4, 1.2, CU2, 5, 0, 8); M.ellip([cx, y0 + 33.6, cz], [1.6, 2, 1.6], CU, 5, 33, 8); M.sphere([cx, y0 + 36, cz], .55, GOLD, 5, 34, 6);
  }
  // Uppsala slott efter fotona: lång laxrosa länga med ljust plåttak och mörka skorstenar, två höga runda torn med mörka kupoler och knopp
  function castle(M, cx, z0, z1, y0) {
    const P = '#eca88c', R = '#8f949b', mid = (z0 + z1) / 2, len = z1 - z0;
    obB(cx - 10.8, cx + 12.8, y0, y0 + 34, z0 - .8, z1 + .8, 'slottet'); obB(cx - 55.7, cx - 8.3, y0, y0 + 29, z1 - 15.7, z1 + 3.7, 'södra flygeln');
    M.box(cx, y0 - 3, mid, 20.6, 3.2, len, '#efe6da', 0, 40);                                       // ljus sockel
    bld(M, cx - 10, cx + 10, z0, z1, 4, 8, 41, { y: y0, fh: 5.75, bay: 5.1, noroof: true }); RM = 14; hip(M, cx, mid, 21.4, len + 1.4, y0 + 23.2, 8, R);
    for (let z = z0 + 8; z < z1 - 4; z += 13) for (const dx of [-4.5, 4.5]) { M.box(cx + dx, y0 + 26, z, 1.6, 6.5, 2.4, '#7a3b2e', 0, 47); M.box(cx + dx, y0 + 32.4, z, 2, .5, 2.8, '#5b5f66', 0, 47); }
    bld(M, cx - 55, cx - 9, z1 - 15, z1 + 3, 4, 8, 45, { y: y0, fh: 5.25, bay: 5.1, noroof: true }); hip(M, cx - 32, z1 - 6, 47.2, 19.2, y0 + 21.2, 7, R); RM = 0;
    M.tube([cx + 4, y0 + 30, mid], [cx + 4, y0 + 42, mid], .15, .12, '#e5e7eb', 5, 0, 4);              // flaggstången
    const tower = (tz, r, h) => { const top = y0 + h + r * .62;
      obC(cx, tz, y0 - 6, top, r + .7, r * .6, 'kupolen'); obC(cx, tz, y0 + h, top + 3, 1.5, .6, 'knoppen');
      M.tube([cx, y0 - 6, tz], [cx, y0 - 1, tz], r + .4, r + .3, '#efe6da', 0, 0, 30); M.tube([cx, y0 - 1, tz], [cx, y0 + h, tz], r, r * .98, P, 0, 0, 30);
      M.tube([cx, y0 + h - 1.2, tz], [cx, y0 + h + .2, tz], r + .5, r + .5, '#f1d7c8', 0, 0, 30);
      M.ellip([cx, y0 + h + .2, tz], [r + .3, r * .62, r + .3], '#4e4446', 5, 44, 14); M.tube([cx, top - .4, tz], [cx, top + 1.2, tz], .9, .7, '#4e4446', 5, 0, 8); M.sphere([cx, top + 1.9, tz], 1, '#3f3739', 5, 46, 8);
      for (let lv = 0; lv < 4; lv++) for (let k = 0; k < 9; k++) { const a = k / 9 * PI * 2 + lv * .2, n = [Math.cos(a), 0, Math.sin(a)]; gwin(M, [cx + n[0] * r, y0 + 2 + lv * 6, tz + n[2] * r], n, [-n[2], 0, n[0]], 1.2, 2.4, '#ffd59a', 2); } };
    tower(z1 + 10, 15, 30); tower(z0 - 8, 14, 29);
  }
  function vasaborgen(M, cx, cz, y0) {   // ruinerna efter Gustav Vasas borg (1549): murar utan tak, valv och gluggar
    const S = '#8c8577', S2 = '#7a7365', r = rng(17); obB(cx - 31, cx + 31, y0 - 3, y0 + 14, cz - 20, cz + 25, 'vasaborgen');
    const wall = (x0, z0, x1, z1, h) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 6));
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, hh = h * (.55 + r() * .45), xa = x0 + (x1 - x0) * a, za = z0 + (z1 - z0) * a, xb = x0 + (x1 - x0) * b, zb = z0 + (z1 - z0) * b;
        const ry = Math.atan2(zb - za, xb - xa); M.box((xa + xb) / 2, y0, (za + zb) / 2, Math.hypot(xb - xa, zb - za) + .2, hh, 2.4, i % 2 ? S : S2, 0, 51, -ry); } };
    wall(cx - 24, cz - 18, cx + 24, cz - 18, 13); wall(cx + 24, cz - 18, cx + 24, cz + 18, 11); wall(cx + 24, cz + 18, cx - 24, cz + 18, 9); wall(cx - 24, cz + 18, cx - 24, cz - 18, 12);
    wall(cx - 4, cz - 18, cx - 4, cz + 18, 8); wall(cx - 24, cz, cx - 4, cz, 6);
    for (let k = 0; k < 4; k++) { const x = cx - 18 + k * 12; M.tube([x - 3, y0, cz - 16.6], [x - 3, y0 + 5, cz - 16.6], .9, .9, S2, 0, 0, 6); M.tube([x + 3, y0, cz - 16.6], [x + 3, y0 + 5, cz - 16.6], .9, .9, S2, 0, 0, 6);
      for (let j = 0; j < 6; j++) { const a0 = PI * j / 6, a1 = PI * (j + 1) / 6; M.tube([x - 3 * Math.cos(a0), y0 + 5 + 3 * Math.sin(a0), cz - 16.6], [x - 3 * Math.cos(a1), y0 + 5 + 3 * Math.sin(a1), cz - 16.6], .8, .8, S, 0, 0, 5); } }
    M.tube([cx + 24, y0 - 3, cz + 18], [cx + 24, y0 + 9, cz + 18], 6, 6, S, 0, 0, 16); disc(M, [cx + 24, y0 + 9, cz + 18], [0, 1, 0], 6, S2, 0, 16);   // tornstump
  }
  // UKK efter närbilderna: en låda i våningsband – glasad bottenvåning, ett lågt plåtband, ett varmt glasband, mellanvolymen,
  // ett glasband runt om och toppvolymen. Plåtarna är vridna (vikta i diagonalen) som snedställda pianotangenter, och de mörka
  // "svarta tangenterna" är smala höga fönster. Ovanpå finns hacket mellan den stora och den lilla toppvolymen med ett snett tak –
  // där går flygturen igenom och upp i skyn.
  const UKK_NOTCH = [11, 21, 25];   // hacket: z från cz+11 till cz+21, snett tak upp till cz+25
  function ukk(M, cx, cz, y0) {
    const H0 = 4.7, H1 = 7, H2 = 9.8, H3 = 21, H4 = 23.5, H5 = 35.5, X0 = cx - 36, X1 = cx + 36, Z0 = cz - 36, Z1 = cz + 36, [n0, n1, n2] = UKK_NOTCH;
    obB(X0 - .8, X1 + .8, y0, y0 + H4 + .5, Z0 - .8, Z1 + .8, 'ukk'); obB(X0 - .8, X1 + .8, y0 + H4 - .5, y0 + H5 + .8, Z0 - .8, cz + n0 + .6, 'ukk'); obB(X0 - .8, X1 + .8, y0 + H4 - .5, y0 + H5 + .8, cz + n1 - .4, Z1 + .8, 'ukk');
    const r = rng(77), WH = ['#f1f3f5', '#e4e7ea', '#d7dbdf'], WIN = '#1c2632';
    // vikta plåtar längs en vägg från a till b (xz), normal n, mellan höjderna ya och yb; win = andel smala fönster
    const wall = (a, b, n, ya, yb, rows, win) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), tg = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], nk = Math.max(1, Math.round(len / 1.9)), w = len / nk;
      const P = (u, y, o) => [a[0] + tg[0] * u + n[0] * o, y0 + y, a[1] + tg[1] * u + n[2] * o];
      q(M, P(0, ya, -.35), P(len, ya, -.35), P(len, yb, -.35), P(0, yb, -.35), WIN, 5, n, 60);           // mörkt glas bakom allt
      for (let k = 0; k < nk; k++) { const u0 = k * w, u1 = (k + 1) * w, isWin = r() < win;
        for (let j = 0; j < rows; j++) { const v0 = ya + (yb - ya) * j / rows, v1 = ya + (yb - ya) * (j + 1) / rows;
          if (isWin && (j === rows - 1 || r() < .6)) continue;                                              // här syns fönstret (svart tangent)
          const f = (k + j) % 2 ? 1 : -1, d = .55 + r() * .25, c = WH[Math.floor(r() * 3)];
          // vridningen: två motsatta hörn står ut, de andra ligger in – plattan viks i diagonalen
          q(M, P(u0 + .06, v0 + .05, f > 0 ? d : 0), P(u1 - .06, v0 + .05, f > 0 ? 0 : d), P(u1 - .06, v1 - .05, f > 0 ? d : 0), P(u0 + .06, v1 - .05, f > 0 ? 0 : d), c, 5, n, 61); } } };
    const band = (a, b, n, ya, yb, col, m) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), tg = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], P = (u, y) => [a[0] + tg[0] * u - n[0] * .8, y0 + y, a[1] + tg[1] * u - n[2] * .8];
      q(M, P(0, ya), P(len, ya), P(len, yb), P(0, yb), col, m, n); for (let u = 2.4; u < len; u += 2.4) M.tube(P(u, ya), P(u, yb), .06, .06, '#3b4048', 5, 0, 3); };
    const sides = [[[X0, Z1], [X0, Z0], [-1, 0, 0]], [[X0, Z0], [X1, Z0], [0, 0, -1]], [[X1, Z0], [X1, Z1], [1, 0, 0]], [[X1, Z1], [X0, Z1], [0, 0, 1]]];
    for (const [a, b, n] of sides) {
      band(a, b, n, 0, H0, '#3a3226', 2);                                  // bottenvåningen: glas med varmt ljus inifrån
      wall(a, b, n, H0, H1, 1, .15);
      band(a, b, n, H1, H2, '#6a5236', 2);                                 // det låga glasbandet (foajén)
      wall(a, b, n, H2, H3, 3, .3);
      band(a, b, n, H3, H4, '#2c3a48', 5);                                 // glasbandet runt om
      M.box((a[0] + b[0]) / 2 + n[0] * .1, y0 + H3 - .25, (a[1] + b[1]) / 2 + n[2] * .1, Math.abs(b[0] - a[0]) + 1.2, .5, Math.abs(b[1] - a[1]) + 1.2, '#d7dbdf', 5, 62);
    }
    // toppvolymerna: den stora och den lilla, med hacket emellan
    const top = (za, zb) => { const S = [[[X0, zb], [X0, za], [-1, 0, 0]], [[X0, za], [X1, za], [0, 0, -1]], [[X1, za], [X1, zb], [1, 0, 0]], [[X1, zb], [X0, zb], [0, 0, 1]]];
      for (const [a, b, n] of S) wall(a, b, n, H4, H5, 3, .25);
      q(M, [X0, y0 + H5, za], [X1, y0 + H5, za], [X1, y0 + H5, zb], [X0, y0 + H5, zb], '#55595f', 0, [0, 1, 0]); };
    top(Z0, cz + n0); top(cz + n2, Z1);
    // hackets golv (terrass) och det sneda taket upp mot den lilla volymen
    q(M, [X0, y0 + H4 + .12, cz + n0], [X1, y0 + H4 + .12, cz + n0], [X1, y0 + H4 + .12, cz + n1], [X0, y0 + H4 + .12, cz + n1], '#6b6f75', 0, [0, 1, 0]);
    q(M, [X0, y0 + H4, cz + n1], [X1, y0 + H4, cz + n1], [X1, y0 + H5, cz + n2], [X0, y0 + H5, cz + n2], '#e9ecef', 5, [0, 1, -1]);
    for (const x of [X0, X1]) t3(M, [x, y0 + H4, cz + n1], [x, y0 + H4, cz + n2], [x, y0 + H5, cz + n2], '#e4e7ea', 5, [x < cx ? -1 : 1, 0, 0]);
    // taket på den låga delen, takhus, entré med gul skylt och flaggor
    q(M, [X0, y0 + H4, Z0], [X1, y0 + H4, Z0], [X1, y0 + H4, Z1], [X0, y0 + H4, Z1], '#55595f', 0, [0, 1, 0]);
    M.box(cx + 8, y0 + H5, cz - 14, 22, 3, 16, '#6b7078', 5, 63);
    M.box(X0 - .9, y0 + H0 + .2, cz + 14, .3, .7, 16, '#ffd400', 2, 64);
    for (const dz of [8, 13, 18]) { M.tube([X0 - 8, y0, cz + dz], [X0 - 8, y0 + 12, cz + dz], .12, .1, '#d1d5db', 5, 0, 4); q(M, [X0 - 8, y0 + 11.8, cz + dz], [X0 - 8, y0 + 11.8, cz + dz + 2.6], [X0 - 8.6, y0 + 9.6, cz + dz + 2.4], [X0 - 8, y0 + 9.6, cz + dz], '#dc2626', 0, [-1, 0, 0]); }
  }
  function bridge(M, z, w) { const xc = RIV(z), S = '#a79f93', n = 20, b = (w || 12) / 2, X = i => xc - 27 + 54 * i / n; obB(xc - 28, xc + 28, -4, 6, z - b - 1, z + b + 1, 'bron');
    const top = x => 2.05 + 1.75 * (1 - ((x - xc) / 27) ** 2), low = x => { for (const s of [-1, 1]) { const u = (x - xc - s * 7.2) / 6; if (Math.abs(u) < 1) return -2.6 + 4.7 * Math.sqrt(1 - u * u); } return -3.6; };
    for (let i = 0; i < n; i++) { const xa = X(i), xb = X(i + 1), ya = top(xa), yb = top(xb); q(M, [xa, ya, z - b + 2], [xb, yb, z - b + 2], [xb, yb, z + b - 2], [xa, ya, z + b - 2], '#6b6866', 0, [0, 1, 0]);
      for (const s of [-1, 1]) { q(M, [xa, ya + .15, z + s * (b - 2)], [xb, yb + .15, z + s * (b - 2)], [xb, yb + .15, z + s * b], [xa, ya + .15, z + s * b], '#bdb6a9', 0, [0, 1, 0]); M.tube([xa, ya + 1.15, z + s * (b - .15)], [xb, yb + 1.15, z + s * (b - .15)], .07, .07, '#2f3a36', 5, 0, 4); if (i % 2 === 0) M.tube([xa, ya, z + s * (b - .15)], [xa, ya + 1.15, z + s * (b - .15)], .06, .06, '#2f3a36', 5, 0, 4); }
      for (let j = 0; j < 4; j++) { const x0 = xa + (xb - xa) * j / 4, x1 = xa + (xb - xa) * (j + 1) / 4; for (const s of [-1, 1]) q(M, [x0, low(x0), z + s * b], [x1, low(x1), z + s * b], [x1, top(x1) + .15, z + s * b], [x0, top(x0) + .15, z + s * b], S, 0, [0, 0, s]); if (low(x0) > -3.5 || low(x1) > -3.5) q(M, [x0, low(x0), z - b], [x1, low(x1), z - b], [x1, low(x1), z + b], [x0, low(x0), z + b], '#6d675f', 0, [0, -1, 0]); } } }

  /* ---------- hus och träd ---------- */
  // en vägg med fönster: u i fönsteraxlar, v i våningar (se fasaden i worldgl.js)
  function wall(M, a, b, y0, y1, n, bays, fl, ci, sd) { const s = sd + fl / 100, v = (p, y, u, w) => M.v([p[0], y, p[1]], n, [u, w, ci], 11, s); M.need(6); v(a, y0, 0, 0); v(b, y0, bays, 0); v(b, y1, bays, fl); v(a, y0, 0, 0); v(b, y1, bays, fl); v(a, y1, 0, fl); }
  const PLASTER = ['#e6d19e', '#d6a873', '#dbb39c', '#e6e0d1', '#bd8061', '#d4c49e', '#b3b5a3', '#944f3d', '#e6a38a', '#ebdbb8', '#f2f0e6', '#212e47'], TILE = [['#99503a', 13], ['#40434a', 14], ['#7d5142', 13], ['#777c82', 14], ['#6da592', 14]];
  // fristående hus: fyra fasader och valmat tak eller sadeltak. o: y, fh (våningshöjd), bay (axelbredd), roof, rh, gable
  function bld(M, x0, x1, z0, z1, fl, ci, sd, o) { o = o || {}; sd += 200;   // frö över 199: inga skyltfönster i bottenvåningen
    const y = o.y == null ? 2 : o.y, fh = o.fh || FL, top = y + fl * fh, bw = o.bay || 3, b = L => Math.max(1, Math.round(L / bw)), rh = o.rh || 5, [rc, rm] = TILE[o.roof == null ? 1 : o.roof];
    wall(M, [x0, z1], [x1, z1], y, top, [0, 0, 1], b(x1 - x0), fl, ci, sd); wall(M, [x1, z0], [x0, z0], y, top, [0, 0, -1], b(x1 - x0), fl, ci, sd + 1); wall(M, [x1, z1], [x1, z0], y, top, [1, 0, 0], b(z1 - z0), fl, ci, sd + 2); wall(M, [x0, z0], [x0, z1], y, top, [-1, 0, 0], b(z1 - z0), fl, ci, sd + 3);
    M.box((x0 + x1) / 2, y - 5, (z0 + z1) / 2, x1 - x0 + .5, 5.3, z1 - z0 + .5, '#8d877c', 0, 0); M.box((x0 + x1) / 2, top - .15, (z0 + z1) / 2, x1 - x0 + 1, .5, z1 - z0 + 1, '#e8e0d0', 0, 0);
    if (o.noroof) return top; RM = rm; if (o.gable) gable(M, x0, x1, z0, z1, top + .3, top + rh, rc, o.gable === 'x', .5, PLASTER[ci]); else hip(M, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 1.2, z1 - z0 + 1.2, top + .3, rh, rc); RM = 0;
    obB(x0 - 1, x1 + 1, y - 5, top + rh + 1.5, z0 - 1, z1 + 1, o.n || 'hus'); return top; }
  // stadshus i rad: fasad mot gatan och gården, blinda gavlar, tak med takkupor och skorstenar
  function house(M, h) {
    const { x, z, t, n, w, d, fl, ci, sd, k } = h, y = H(x, z) - .1, top = y + fl * FL + .5, rh = h.roof === 3 ? 1.2 : d * (.40 + k * .08), Q = (u, v) => [x + t[0] * u + n[0] * v, z + t[1] * u + n[1] * v], a = w / 2, b = d / 2, bays = Math.max(2, Math.round(w / 3)), N = [n[0], 0, n[1]], T3 = [t[0], 0, t[1]], neg = v => [-v[0], 0, -v[2]];
    const P = (u, v, yy) => { const q2 = Q(u, v); return [q2[0], yy, q2[1]]; };
    wall(M, Q(-a, b), Q(a, b), y, top, N, bays, fl, ci, sd); wall(M, Q(a, -b), Q(-a, -b), y, top, neg(N), bays, fl, ci, sd + 1); wall(M, Q(a, b), Q(a, -b), y, top, T3, 3, fl, ci + 20, sd); wall(M, Q(-a, -b), Q(-a, b), y, top, neg(T3), 3, fl, ci + 20, sd);
    if (y > 2.3) { q(M, P(-a, b, y - 6), P(a, b, y - 6), P(a, b, y), P(-a, b, y), '#8d877c', 0, N); q(M, P(-a, -b, y - 6), P(a, -b, y - 6), P(a, -b, y), P(-a, -b, y), '#8d877c', 0, neg(N)); q(M, P(a, -b, y - 6), P(a, b, y - 6), P(a, b, y), P(a, -b, y), '#8d877c', 0, T3); q(M, P(-a, -b, y - 6), P(-a, b, y - 6), P(-a, b, y), P(-a, -b, y), '#8d877c', 0, neg(T3)); }
    const [rc, rm] = TILE[h.roof], e = .55, wc = PLASTER[ci];
    if (h.roof === 3) { q(M, P(-a, -b, top + .1), P(a, -b, top + .1), P(a, b, top + .1), P(-a, b, top + .1), '#6f7276', 0, [0, 1, 0]); for (const s of [-1, 1]) q(M, P(-a, s * b, top), P(a, s * b, top), P(a, s * b, top + .9), P(-a, s * b, top + .9), wc, 0, [N[0] * s, 0, N[2] * s]); M.box(x, top, z, 5, 2.6, 4, '#8b8f94', 0, 0, Math.atan2(t[1], t[0])); }
    else { for (const s of [-1, 1]) { q(M, P(-a, s * (b + e), top - .25), P(a, s * (b + e), top - .25), P(a, 0, top + rh), P(-a, 0, top + rh), rc, rm, [N[0] * s, 1, N[2] * s], sd % 9); q(M, P(-a, s * (b + e), top - .5), P(a, s * (b + e), top - .5), P(a, s * (b + e), top - .22), P(-a, s * (b + e), top - .22), '#e2d9c8', 0, [N[0] * s, 0, N[2] * s]);
        t3(M, P(s * a, -b, top - .2), P(s * a, b, top - .2), P(s * a, 0, top + rh - .15), wc, 0, [T3[0] * s, 0, T3[2] * s]); }
      const nd = k > .35 ? Math.floor(w / 5.5) : 0; for (let i = 0; i < nd; i++) for (const s of k > .7 ? [-1, 1] : [1]) { const u = -a + w * (i + .5) / nd, v0 = b - 1.3, f = 1 - v0 / (b + e), yb = top - .25 + (rh + .25) * f, yt = yb + 2, v1 = Math.max(.4, (b + e) * (1 - (yt - top + .25) / (rh + .25))), sn = [N[0] * s, 0, N[2] * s];
        q(M, P(u - .9, s * v0, yb - .3), P(u + .9, s * v0, yb - .3), P(u + .9, s * v0, yt), P(u - .9, s * v0, yt), wc, 0, sn); q(M, P(u - .55, s * (v0 + .06), yb + .35), P(u + .55, s * (v0 + .06), yb + .35), P(u + .55, s * (v0 + .06), yt - .3), P(u - .55, s * (v0 + .06), yt - .3), (sd + i) % 3 ? '#2a3140' : '#ffce86', (sd + i) % 3 ? 5 : 2, sn);
        for (const o2 of [-1, 1]) t3(M, P(u + o2 * .9, s * v0, yb - .3), P(u + o2 * .9, s * v0, yt), P(u + o2 * .9, s * v1, yt), wc, 0, [T3[0] * o2, 0, T3[2] * o2]); q(M, P(u - 1.15, s * (v0 + .3), yt - .02), P(u + 1.15, s * (v0 + .3), yt - .02), P(u + 1.15, s * Math.max(.1, v1 - .5), yt + .35), P(u - 1.15, s * Math.max(.1, v1 - .5), yt + .35), rc, 0, [0, 1, 0]); }
      for (const u of k > .5 ? [-.28, .3] : [.12]) { const c = Q(u * w, -.8); M.box(c[0], top + rh - 1.6, c[1], 1.3, 2.9, .9, '#85503f', 0, 0, Math.atan2(t[1], t[0])); M.box(c[0], top + rh + 1.3, c[1], 1.6, .25, 1.2, '#55504c', 0, 0, Math.atan2(t[1], t[0])); } }
    const ex = Math.abs(t[0]) * a + Math.abs(n[0]) * b + 1, ez = Math.abs(t[1]) * a + Math.abs(n[1]) * b + 1; obB(x - ex, x + ex, y - 5, top + rh + 1.6, z - ez, z + ez, 'hus');
  }
  const LEAF = [['#6f8f3e', '#7f9d48', '#5c7c35'], ['#8a9a45', '#9aa850', '#78893a'], ['#557a3c', '#648a45', '#486b34']];
  function tree(M, x, y, z, h, k, sd) { const r = rng(sd * 131 + 7), cs = LEAF[k % 3]; M.tube([x, y - .4, z], [x + (r() - .5) * .6, y + h * .5, z], h * .035, h * .022, '#4a3a2e', 0, 0, 4);
    const R = h * .27; M.ellip([x, y + h * .66, z], [R, h * .29, R], cs[0], 15, sd % 17, 4); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r() * 1.2, d = R * .62; M.ellip([x + Math.cos(a) * d, y + h * (.56 + r() * .16), z + Math.sin(a) * d], [R * .72, h * .19, R * .72], cs[1 + i % 2], 15, (sd + i * 5) % 17, 4); } }
  // klippta häckar och koner i barockträdgården, och orangeriet Linneanum längst i väster
  function botaniska(M) { const y = (x, z) => H(x, z), HG = '#4f7038';
    for (const cx of [-321, -283]) for (const cz of [139, 173, 207, 241]) { const w = 15, d = 13, yy = y(cx, cz) - .2; M.box(cx, yy, cz - d, w * 2, 1.7, 1.5, HG, 15, 3); M.box(cx, yy, cz + d, w * 2, 1.7, 1.5, HG, 15, 3); M.box(cx - w, yy, cz, 1.5, 1.7, d * 2, HG, 15, 3); M.box(cx + w, yy, cz, 1.5, 1.7, d * 2, HG, 15, 3);
      for (const a of [-1, 1]) for (const b of [-1, 1]) M.cone([cx + a * w, y(cx + a * w, cz + b * d) + .8, cz + b * d], 6.2, 1.8, '#456534', 15, 5, 7); M.tube([cx, yy, cz], [cx, yy + .9, cz], 4, 4, HG, 15, 2, 12); disc(M, [cx, yy + .95, cz], [0, 1, 0], 3.3, ['#d9577a', '#e8b23e', '#c94f4f', '#b66bd0'][(cx + cz) & 3], 0, 12); }
    M.tube([-302, 1.6, 190], [-302, 2.6, 190], 5.2, 5.2, '#c9c0ae', 0, 0, 20); disc(M, [-302, 2.5, 190], [0, 1, 0], 4.5, '#4a6d86', 5, 20);
    bld(M, -353, -345, 160, 220, 1, 10, 61, { fh: 7.5, bay: 3.4, roof: 1, rh: 4, n: 'linneanum' }); for (let i = 0; i < 8; i++) M.tube([-342.4, 2, 178.8 + i * 3.2], [-342.4, 9.2, 178.8 + i * 3.2], .62, .52, '#f1ece0', 0, 0, 8);
    M.box(-342.9, 9.2, 190, 4.6, 1.5, 25.6, '#ece6d8', 0, 0); t3(M, [-340.5, 10.7, 177.2], [-340.5, 10.7, 202.8], [-340.5, 15, 190], '#ece6d8', 0, [1, 0, 0]); RM = 14; gable(M, -346, -341, 177.2, 202.8, 10.7, 15, '#40434a', true, 0); RM = 0; }
  function carolina(M, cx, cz) { const y = 3.2, top = bld(M, cx - 11, cx + 11, cz - 30, cz + 30, 4, 9, 41, { y, fh: 5, bay: 4.2, roof: 1, rh: 5.5, n: 'carolina' });
    M.box(cx + 11.4, y, cz, 1.4, 20.4, 20, '#e6d5ae', 0, 0); for (let i = 0; i < 6; i++) M.tube([cx + 12.3, y + 4.6, cz - 8.5 + i * 3.4], [cx + 12.3, y + 18.6, cz - 8.5 + i * 3.4], .62, .55, '#f0e6cc', 0, 0, 7); t3(M, [cx + 12.6, top + .3, cz - 11], [cx + 12.6, top + .3, cz + 11], [cx + 12.6, top + 4.6, cz], '#ead9b4', 0, [1, 0, 0]);
    for (let i = 0; i < 5; i++) M.box(cx + 14 + i * 1.2, y - 4, cz, 1.3, 4 + (4 - i) * .42, 14 - i * .6, '#b9b0a0', 0, 0); for (let i = 0; i < 3; i++) q(M, [cx + 12.75, y, cz - 5.6 + i * 4], [cx + 12.75, y, cz - 2.4 + i * 4], [cx + 12.75, y + 4, cz - 2.4 + i * 4], [cx + 12.75, y + 4, cz - 5.6 + i * 4], '#ffcf8a', 2, [1, 0, 0]); }
  function trefaldighet(M, cx, cz) { const y = 2, B = '#8f6a56', G = '#a39a8b'; M.box(cx, y, cz, 34, 9, 13, G, 12, 0); RM = 13; gable(M, cx - 17, cx + 17, cz - 6.5, cz + 6.5, y + 9, y + 19, '#4a4240', true, .4, B); M.box(cx + 3, y, cz, 9, 9, 24, G, 12, 0); gable(M, cx - 1.5, cx + 7.5, cz - 12, cz + 12, y + 9, y + 17, '#4a4240', false, .4, B); RM = 0;
    M.box(cx - 20.5, y, cz, 8.6, 21, 8.6, B, 12, 0); M.box(cx - 20.5, y + 20.8, cz, 9.2, .7, 9.2, '#e3d9c5', 0, 0); spire(M, cx - 20.5, y + 21.4, cz, 5, 15, '#33302f', false); cross(M, cx - 20.5, y + 36, cz, 1.6);
    for (const s of [-1, 1]) for (const dx of [-12, -6, 12]) gwin(M, [cx + dx, y + 3, cz + s * 6.5], [0, 0, s], [1, 0, 0], 1.5, 3.4, '#f0b86a', 2); obB(cx - 26, cx + 18, y, y + 20, cz - 12.6, cz + 12.6, 'trefaldighet'); obC(cx - 20.5, cz, y, y + 39, 6.4, .6, 'trefaldighets torn'); }
  function flustret(M, cx, cz) { bld(M, cx - 12, cx + 12, cz - 6, cz + 6, 2, 10, 71, { fh: 4, bay: 2.6, roof: 1, rh: 3.4, n: 'flustret' }); for (const s of [-1, 1]) { const x = cx + s * 12.5; M.tube([x, 1, cz + 4], [x, 14, cz + 4], 3.6, 3.5, '#f2efe6', 0, 0, 14); M.tube([x, 13.8, cz + 4], [x, 14.4, cz + 4], 4.1, 4.1, '#ded7c7', 0, 0, 14); M.ellip([x, 14.4, cz + 4], [3.7, 4.4, 3.7], '#5c9d8a', 14, 0, 8); M.tube([x, 18.4, cz + 4], [x, 21.5, cz + 4], .35, .05, '#5c9d8a', 5, 0, 5);
      for (let k = 0; k < 7; k++) { const a = k / 7 * PI * 2, n = [Math.cos(a), 0, Math.sin(a)]; gwin(M, [x + n[0] * 3.55, 8.6, cz + 4 + n[2] * 3.55], n, [-n[2], 0, n[0]], 1, 2, '#ffd59a', 2); } obC(x, cz + 4, 0, 22, 4.4, 1, 'flustret'); } }
  // gamla stationshuset: mittparti med trappstegsgavel och två flyglar, perronger med tak
  function station(M) { const z = 92, x = RAIL(z) - 33; bld(M, x - 6, x + 6, z - 27, z + 27, 1, 5, 81, { fh: 5.2, bay: 3, roof: 1, rh: 3.6, n: 'stationen' }); const ty = bld(M, x - 7.5, x + 7.5, z - 9, z + 9, 2, 5, 83, { fh: 5, bay: 3, roof: 1, rh: 6.5, gable: 'x', n: 'stationen' });
    for (const s of [-1, 1]) { bld(M, x - 7, x + 7, z + s * 27 - 5.5, z + s * 27 + 5.5, 2, 5, 85, { fh: 4.4, bay: 2.8, roof: 1, rh: 4.6, n: 'stationen' }); const gx = x + s * 7.8; [[8.6, 1.6], [6.4, 3.6], [4.2, 5.4], [2, 7.2]].forEach(([w, hh]) => M.box(gx, ty, z, .9, hh, w * 2, '#e9dcc0', 0, 0)); disc(M, [gx + s * .5, ty + 3, z], [s, 0, 0], 1.3, '#fff6dc', 2, 16); }
    for (const [o, z0, z1] of [[0, 14, 172], [-12.6, 40, 150]]) { for (let zz = z0; zz < z1; zz += 8) { const za = zz, zb = Math.min(z1, zz + 8), xa = RAIL(za) + o, xb = RAIL(zb) + o, w = 1.95; q(M, [xa - w, 3, za], [xa + w, 3, za], [xb + w, 3, zb], [xb - w, 3, zb], '#b4aca0', 0, [0, 1, 0]); for (const s of [-1, 1]) { q(M, [xa + s * w, 1.8, za], [xb + s * w, 1.8, zb], [xb + s * w, 3, zb], [xa + s * w, 3, za], '#8b857b', 0, [s, 0, 0]); q(M, [xa + s * (w - .35), 3.03, za], [xa + s * (w - .1), 3.03, za], [xb + s * (w - .1), 3.03, zb], [xb + s * (w - .35), 3.03, zb], '#f1e9d6', 0, [0, 1, 0]); }
        if (zz >= z0 + 24 && zz < z1 - 28) { const ww = 2.5; for (const s of [-1, 1]) { q(M, [xa, 6.5, za], [xb, 6.5, zb], [xb + s * ww, 7.2, zb], [xa + s * ww, 7.2, za], '#6f777d', 14, [-s * .3, 1, 0]); } M.tube([xa, 3, za], [xa, 6.5, za], .16, .14, '#3b4147', 5, 0, 5); if (((zz - z0) / 8) % 2 < 1) M.box(xa, 6.1, za + 4, .5, .12, 4, '#ffe3b0', 2, 0); } } } }
  // Frodeparken: högt böjt bostadshus med mörkblå solcellsfasad mot spåren
  function frode(M) { const cx = 268, cz = 58, R0 = 44, R1 = 31, n = 11, a0 = PI * .66, a1 = PI * 1.36, y = 2, fl = 8, top = y + fl * FL; const A = i => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a), Math.sin(a)]; };
    for (let i = 0; i < n; i++) { const p = A(i), s = A(i + 1), m = V.norm([p[0] + s[0], 0, p[1] + s[1]]); wall(M, [cx + p[0] * R0, cz + p[1] * R0], [cx + s[0] * R0, cz + s[1] * R0], y, top, m, 3, fl, 11, 91); wall(M, [cx + s[0] * R1, cz + s[1] * R1], [cx + p[0] * R1, cz + p[1] * R1], y, top, [-m[0], 0, -m[2]], 3, fl, 3, 92);
      q(M, [cx + p[0] * R0, top, cz + p[1] * R0], [cx + s[0] * R0, top, cz + s[1] * R0], [cx + s[0] * R1, top + 1.6, cz + s[1] * R1], [cx + p[0] * R1, top + 1.6, cz + p[1] * R1], '#30394a', 14, [0, 1, 0]); const mx = cx + m[0] * (R0 + R1) / 2, mz = cz + m[2] * (R0 + R1) / 2; obB(mx - 9, mx + 9, y, top + 3, mz - 9, mz + 9, 'frodeparken'); }
    for (const i of [0, n]) { const p = A(i), tg = i ? [-p[1], 0, p[0]] : [p[1], 0, -p[0]]; wall(M, [cx + p[0] * R0, cz + p[1] * R0], [cx + p[0] * R1, cz + p[1] * R1], y, top + .8, tg, 3, fl, 3, 93); } }
  // Vaksala torg: rader av torgstånd
  function torg(M, x0, z0, nx, nz, dx, dz, sd) { const r = rng(sd), CO = ['#d9534f', '#f0ead8', '#4f8a5b', '#e0a63a', '#4d7fb3']; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + i * dx, z = z0 + j * dz, c = CO[Math.floor(r() * 5)]; M.box(x, 2, z, 3.2, 1, 1.8, '#8a6b4a', 8, 0); for (const a of [-1, 1]) M.tube([x + a * 1.6, 2, z], [x + a * 1.6, 4.6, z], .07, .07, '#ddd', 0, 0, 3); q(M, [x - 2, 4.4, z - 1.6], [x + 2, 4.4, z - 1.6], [x + 2, 5.3, z], [x - 2, 5.3, z], c, 0, [0, 1, -1]); q(M, [x - 2, 4.4, z + 1.6], [x + 2, 4.4, z + 1.6], [x + 2, 5.3, z], [x - 2, 5.3, z], c, 0, [0, 1, 1]); } }

  /* ---------- järnvägen ---------- */
  const TRK = [-8.2, -3.7, 3.7, 8.2];
  function railway(M) {
    for (let z = -330; z < 330; z += 6) { const z1 = z + 6, a = RAIL(z), b = RAIL(z1); for (const o of TRK) for (const g of [-.75, .75]) q(M, [a + o + g - .11, 2.32, z], [a + o + g + .11, 2.32, z], [b + o + g + .11, 2.32, z1], [b + o + g - .11, 2.32, z1], '#c9c2b8', 5, [0, 1, 0]); }
    for (let z = -330; z < 330; z += 1.5) for (const o of TRK) { const x = RAIL(z) + o; q(M, [x - 1.3, 2.12, z - .28], [x + 1.3, 2.12, z - .28], [x + 1.3, 2.12, z + .28], [x - 1.3, 2.12, z + .28], '#8e857b', 0, [0, 1, 0]); }
    for (let z = -312; z <= 312; z += 48) { if (Math.abs(z - AXIS) < 14) continue; const x = RAIL(z); for (const s of [-1, 1]) M.tube([x + s * 11.4, 2, z], [x + s * 11.4, 10, z], .2, .16, '#6f7780', 5, 0, 5); M.box(x, 9.5, z, 23, .28, .28, '#6f7780', 5, 0); for (const o of TRK) M.box(x + o, 8.4, z, .12, 1.2, .12, '#3b4147', 0, 0); }
    // bron där Vaksalagatan går under spåren, med stödmurar längs nedfarten
    const xb = RAIL(AXIS); M.box(xb, 1.1, AXIS, 25, 1.05, 21, '#8a8378', 0, 0); for (const s of [-1, 1]) { M.box(xb, 2.1, AXIS + s * 10.2, 25, 1.1, .4, '#a8a196', 0, 0); M.box(xb, -3.6, AXIS + s * 9.2, 25, 4.8, 1.4, '#7d766c', 0, 0);
      for (const e of [-1, 1]) for (let i = 0; i < (e < 0 ? 8 : 2); i++) { const x0 = 12.5 + i * 4.2, x1 = x0 + 4.2; M.box(xb + e * (x0 + x1) / 2, -3.8, AXIS + s * 8.6, 4.3, 5.9, 1, '#9b9489', 0, 0); M.box(xb + e * (x0 + x1) / 2, 2.05, AXIS + s * 9.8, 4.3, .12, 3.4, '#b9b2a5', 0, 0); M.box(xb + e * (x0 + x1) / 2, 2.1, AXIS + s * 8.7, 4.3, .9, .12, '#4a4f55', 5, 0); } }
    // spåren försvinner in under en överdäckning i var ände
    for (const s of [-1, 1]) { const zc = s * 341, x = RAIL(s * 332); for (const e of [-1, 1]) M.box(x + e * 13.4, 0, zc, 3, 11.5, 30, '#9a9286', 12, 0); M.box(x, 9.2, zc, 30, 2.6, 30, '#9a9286', 12, 0); M.box(x, 11.8, zc, 27, .6, 27, '#6f8a4a', 15, 2); q(M, [x - 12, 1.8, zc + s * 10], [x + 12, 1.8, zc + s * 10], [x + 12, 9.3, zc + s * 10], [x - 12, 9.3, zc + s * 10], '#14110f', 0, [0, 0, -s]); obB(x - 15, x + 15, 0, 14, zc - 15, zc + 15, 'överdäckningen'); for (let i = 0; i < 4; i++) tree(M, x - 10 + i * 6.6, 12, zc + (i % 2 ? 6 : -6), 6, i, 400 + i); }
  }
  // tågvagn: ljus kaross, mörkt fönsterband med tänt ljus, gult fält vid dörrarna. Längdriktning x. front = förarhytt i +x-änden
  const carM = {};
  function car(front) { const key = front ? 'f' : 'm'; if (carM[key]) return carM[key]; const M = carM[key] = new Mesh(4000), L = 12.4, S = [[1.45, .9], [1.55, 1.6], [1.55, 3.4], [1.3, 4.2], [.7, 4.55], [0, 4.62]], W = '#eceae4', B = '#23282f', Y = '#f2b632', prof = []; S.forEach(p => prof.push([p[0], p[1]])); S.slice(0, -1).reverse().forEach(p => prof.push([-p[0], p[1]]));
    const nose = front ? 3.4 : 0, x1 = L - nose;
    for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1], n = V.norm([0, a[0] - b[0], b[1] - a[1]]), hint = [0, (a[1] + b[1]) / 2 - 2.4, (a[0] + b[0]) / 2]; q(M, [-L, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [-L, b[1], b[0]], a[1] < 1.65 && b[1] < 1.65 ? '#3f6f9e' : W, 5, hint);
      if (front) { const f = p => [L - .15 - Math.max(0, p[1] - 2) * 1.05, Math.min(p[1], 4.0), p[0] * .74]; q(M, [x1, a[1], a[0]], f(a), f(b), [x1, b[1], b[0]], a[1] < 1.65 && b[1] < 1.65 ? '#3f6f9e' : Y, 5, hint); } }
    const cap = (x, s, col, f) => { for (let i = 1; i < prof.length - 1; i++) t3(M, f(prof[0]), f(prof[i]), f(prof[i + 1]), col, 5, [s, .2, 0]); };
    cap(-L, -1, '#3a3f46', p => [-L, p[1], p[0]]); if (front) { cap(L, 1, Y, p => [L - .15 - Math.max(0, p[1] - 2) * 1.05, Math.min(p[1], 4.0), p[0] * .74]); q(M, [L - .35, 2.25, -.98], [L - .35, 2.25, .98], [L - 1.95, 3.75, .84], [L - 1.95, 3.75, -.84], '#171c24', 5, [1, .4, 0]); for (const s of [-1, 1]) M.sphere([L - .1, 1.55, s * .78], .22, '#fff4d6', 2, 0, 5); } else cap(L, 1, '#3a3f46', p => [L, p[1], p[0]]);
    for (const s of [-1, 1]) { const z = s * 1.565; q(M, [-L + .5, 2.2, z], [x1 - .3, 2.2, z], [x1 - .3, 3.25, z], [-L + .5, 3.25, z], B, 5, [0, 0, s]); for (let x = -L + 1.2; x < x1 - 1.8; x += 1.9) { if (Math.abs(x + .9 - 5) < 1 || Math.abs(x + .9 + 6) < 1) continue; q(M, [x, 2.32, z + s * .02], [x + 1.45, 2.32, z + s * .02], [x + 1.45, 3.12, z + s * .02], [x, 3.12, z + s * .02], '#ffd896', 2, [0, 0, s]); }
      for (const dx of [5, -6]) { q(M, [dx - .95, 1.05, z + s * .03], [dx + .95, 1.05, z + s * .03], [dx + .95, 3.35, z + s * .03], [dx - .95, 3.35, z + s * .03], Y, 5, [0, 0, s]); for (const k of [-.46, .46]) q(M, [dx + k - .3, 2.1, z + s * .05], [dx + k + .3, 2.1, z + s * .05], [dx + k + .3, 3.1, z + s * .05], [dx + k - .3, 3.1, z + s * .05], '#ffe2ae', 2, [0, 0, s]); } }
    for (const x of [-8.4, 8]) M.box(x, .1, 0, 3.6, .85, 2.3, '#2b2b2e', 0, 0); M.box(-1, .35, 0, 9, .6, 2.2, '#3a3a3e', 0, 0); M.box(-3, 4.55, 0, 4, .35, 1.5, '#a9adb2', 0, 0); if (!front) { M.tube([4, 4.6, 0], [5.4, 5.7, 0], .06, .06, '#333', 0, 0, 3); M.tube([5.4, 5.7, 0], [4.6, 6.5, 0], .06, .06, '#333', 0, 0, 3); M.box(4.6, 6.45, 0, .2, .1, 1.7, '#333', 0, 0); }
    return M; }
  let busM = null;
  function bus() { if (busM) return busM; const M = busM = new Mesh(1200), G = '#3f8f4e'; M.box(0, .45, 0, 12, 2.7, 2.5, G, 5, 0); M.box(0, 3.1, 0, 10.6, .3, 2, '#e8ece6', 5, 0); for (const s of [-1, 1]) { q(M, [-5.7, 1.65, s * 1.27], [5.7, 1.65, s * 1.27], [5.7, 2.75, s * 1.27], [-5.7, 2.75, s * 1.27], '#ffe0a6', 2, [0, 0, s]); for (let x = -4.4; x < 5; x += 1.9) M.box(x, 1.6, s * 1.26, .22, 1.2, .1, '#22362a', 0, 0); for (const x of [-3.6, 3.8]) M.tube([x, .5, s * 1.1], [x, .5, s * 1.3], .5, .5, '#1b1b1d', 0, 0, 10, true); }
    q(M, [6.02, 1.3, -1.1], [6.02, 1.3, 1.1], [6.02, 2.9, 1.1], [6.02, 2.9, -1.1], '#26303a', 5, [1, 0, 0]); for (const s of [-1, 1]) M.sphere([6, .8, s * .9], .16, '#fff4d6', 2, 0, 4); return M; }
  const deckY = (x, z) => { const u = (x - RIV(z)) / 27; return Math.abs(u) < 1 ? 2.05 + 1.75 * (1 - u * u) : H(x, z); };

  /* ---------- pjäserna ---------- */
  const tokMesh = {};
  function tokenModel(k, col) {
    const M = new Mesh(12000), gold = '#f2cd5c', c = C(col);
    M.tube([0, 0, 0], [0, 3, 0], 11, 10.4, c, 5, 0, 28); M.tube([0, 3, 0], [0, 3.8, 0], 10.4, 9.6, gold, 5, 0, 28); disc(M, [0, 3.8, 0], [0, 1, 0], 9.6, c, 5, 28);
    M.tube([0, 3.8, 0], [0, 8, 0], 4.2, 2.8, c, 5, 0, 18);
    if (k === 0) { // studentmössa: vit kulle, svart band och skärm, kokard i blått och gult
      M.tube([0, 8, 0], [0, 14, 0], 7.4, 7.4, '#141414', 0, 0, 24); M.tube([0, 14, 0], [0, 20, 0], 7.6, 8.4, '#f8f7f2', 0, 0, 24); disc(M, [0, 20, 0], [0, 1, 0], 8.4, '#f8f7f2', 0, 24);
      M.ellip([0, 9, 6.5], [6.4, .8, 5], '#0d0d0d', 5, 0, 10); M.sphere([0, 13, 7.6], 1.6, '#1d4ed8', 5, 0, 8); M.sphere([0, 13, 8.6], .9, '#facc15', 5, 0, 6);
    } else if (k === 1) { // cykel
      const ring = (cx) => { for (let j = 0; j < 20; j++) { const a0 = j / 20 * PI * 2, a1 = (j + 1) / 20 * PI * 2; M.tube([cx + Math.cos(a0) * 6, 15 + Math.sin(a0) * 6, 0], [cx + Math.cos(a1) * 6, 15 + Math.sin(a1) * 6, 0], .9, .9, '#1f2937', 0, 0, 6); }
        for (let j = 0; j < 6; j++) { const a = j / 6 * PI; M.tube([cx - Math.cos(a) * 5.6, 15 - Math.sin(a) * 5.6, 0], [cx + Math.cos(a) * 5.6, 15 + Math.sin(a) * 5.6, 0], .15, .15, '#cbd5e1', 5, 0, 3); } };
      ring(-8); ring(8); const fr = c;
      [[[-8, 15, 0], [-1, 15, 0]], [[-1, 15, 0], [-4, 23, 0]], [[-8, 15, 0], [-4, 23, 0]], [[-1, 15, 0], [6, 23, 0]], [[-4, 23, 0], [6, 23, 0]], [[6, 23, 0], [8, 15, 0]], [[6, 23, 0], [5, 27, 0]]].forEach(([a, b]) => M.tube(a, b, .8, .8, fr, 5, 0, 8));
      M.tube([3, 27, -3], [5, 27, 3], .6, .6, '#111827', 0, 0, 6); M.ellip([-4.5, 24.2, 0], [2.4, .8, 1.3], '#111827', 0, 0, 8); M.tube([0, 8, 0], [-1, 15, 0], 1.6, 1.2, c, 5, 0, 8);
    } else if (k === 2) { // stjärndelfinen
      const T = new Mesh(20000); if (WGL.parts && WGL.parts.dolphin) { WGL.parts.dolphin(T, { A: .3, ph: 1.2, bend: -.35, fluke: .4 }); WGL.parts.put(M, T, [-10, 12, 0], 0, .55, 0, 26); }
      else M.ellip([0, 18, 0], [10, 5, 4], '#3f6fd1', 5, 0, 12);
      M.tube([0, 8, 0], [0, 13, 0], 1.6, 1.2, c, 5, 0, 8);
    } else if (k === 3) { // uggla
      M.ellip([0, 15, 0], [7, 8.5, 6.5], '#8b5e34', 0, 0, 14); M.ellip([0, 13.5, 3.5], [5, 6, 3.4], '#d8bf94', 0, 0, 12); M.ellip([0, 24, 0], [6.6, 5.4, 6], '#9a6a3c', 0, 0, 14);
      for (const s of [-1, 1]) { M.sphere([s * 2.7, 24.6, 4.8], 2.3, '#fdf6e3', 0, 0, 10); M.sphere([s * 2.7, 24.6, 6.7], 1.15, '#f59e0b', 5, 0, 8); M.sphere([s * 2.7, 24.6, 7.5], .6, '#111', 5, 0, 6); M.cone([s * 4.2, 28.4, 0], 4, 1.4, '#7c4f2b', 0, 0, 6);
        M.ellip([s * 6.4, 15, -.5], [1.8, 6.5, 4.2], '#6f4626', 0, 0, 10); }
      M.cone([0, 22.4, 6.2], -2.4, .9, '#e0a526', 5, 0, 6); M.tube([0, 8, 0], [0, 8.5, 0], 3, 3, '#d97706', 0, 0, 8);
    } else if (k === 4) { // segelbåt
      M.ellip([0, 11, 0], [11, 3.4, 4.2], '#f8fafc', 5, 0, 14); M.ellip([0, 11.6, 0], [10.4, 2.2, 3.6], '#7c4a1e', 8, 0, 12); M.box(0, 8, 0, 12, 3, 4.6, c, 5, 0);
      M.tube([1, 12, 0], [1, 31, 0], .5, .4, '#5b3a1e', 0, 0, 6);
      const sail = (a, b, cc, col2) => { t3(M, a, b, cc, col2, 0, [0, 0, 1]); t3(M, a, cc, b, col2, 0, [0, 0, -1]); };
      sail([1.6, 13.5, .2], [1.6, 30.5, .2], [11, 13.5, .2], '#fffbeb'); sail([.4, 14, .2], [.4, 28, .2], [-8.5, 14, .2], '#fef3c7');
      M.tube([1, 31, 0], [1, 33, 0], .2, .2, c, 0, 0, 4); t3(M, [1, 33, 0], [1, 31.5, 0], [4.2, 32.3, 0], c, 0, [0, 0, 1]);
    } else { // klocka
      M.tube([0, 9, 0], [0, 11, 0], 9, 8.6, gold, 5, 0, 26); M.tube([0, 11, 0], [0, 16, 0], 8.6, 6.2, gold, 5, 0, 26); M.tube([0, 16, 0], [0, 23, 0], 6.2, 4.8, gold, 5, 0, 26);
      M.ellip([0, 23, 0], [4.8, 2.6, 4.8], gold, 5, 0, 14); M.tube([0, 25, 0], [0, 28, 0], 1.1, 1.1, '#b45309', 5, 0, 10); M.sphere([0, 9.5, 0], 2.4, '#7c2d12', 5, 0, 8); M.tube([0, 9, 0], [0, 9, 0.01], 8.6, 8.6, '#2b1d0e', 0, 0, 26);
    }
    return M;
  }
  const TOKCOL = ['#e11d48', '#2563eb', '#0d9488', '#b45309', '#16a34a', '#9333ea'];
  function cardPile(M, x, z, y0, col, deck) {
    const r = rng(deck === 'ch' ? 5 : 9);
    for (let i = 0; i < 16; i++) M.box(x + (r() - .5) * 1.5, y0 + i * 1.05, z + (r() - .5) * 1.5, 64, .95, 42, i === 15 ? col : (i % 2 ? '#f7f2e4' : '#efe8d6'), 0, 0, (r() - .5) * .08);
    const top = y0 + 16 * 1.05 + .05;
    if (deck === 'ch') { // stort frågetecken
      for (let j = 0; j < 14; j++) { const a0 = PI * 1.1 - j / 14 * PI * 1.45, a1 = PI * 1.1 - (j + 1) / 14 * PI * 1.45; M.tube([x + Math.cos(a0) * 8, top + .4, z - 4 - Math.sin(a0) * 8], [x + Math.cos(a1) * 8, top + .4, z - 4 - Math.sin(a1) * 8], 2.2, 2.2, '#7c2d12', 0, 0, 6); }
      M.tube([x + Math.cos(-PI * .35) * 8, top + .4, z - 4 - Math.sin(-PI * .35) * 8], [x, top + .4, z + 8], 2.2, 2.2, '#7c2d12', 0, 0, 6); M.sphere([x, top + .4, z + 15], 2.6, '#7c2d12', 0, 0, 8);
    } else { // sköld
      const pts = [[-12, -14], [12, -14], [12, 0], [0, 15], [-12, 0]].map(([a, b]) => [x + a, top + .3, z + b]); for (let k = 1; k < pts.length - 1; k++) t3(M, pts[0], pts[k], pts[k + 1], '#1e3a8a', 5, [0, 1, 0]);
      M.box(x, top + .35, z - 6, 24, .3, 3, '#facc15', 5, 0);
    }
  }
  function die(M, x, z, y0, v, s, ry) {
    const cr = Math.cos(ry), sr = Math.sin(ry), R = p => [x + p[0] * cr - p[2] * sr, y0 + p[1], z + p[0] * sr + p[2] * cr];
    M.box(x, y0, z, s, s, s, '#f5f1e6', 5, 0, ry);
    const P = { 1: [[0, 0]], 2: [[-.25, -.25], [.25, .25]], 3: [[-.27, -.27], [0, 0], [.27, .27]], 4: [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]], 5: [[-.27, -.27], [.27, -.27], [0, 0], [-.27, .27], [.27, .27]], 6: [[-.25, -.28], [.25, -.28], [-.25, 0], [.25, 0], [-.25, .28], [.25, .28]] };
    const pip = (c, n, col) => disc(M, c, n, s * .085, col, 0, 10);
    P[v].forEach(([a, b]) => pip(R([a * s, s + .05, b * s]), [0, 1, 0], v === 1 ? '#c81e1e' : '#1c0a0a'));
    P[7 - v === v ? 2 : 3].forEach(([a, b]) => pip(R([a * s, (b + .5) * s, s / 2 + .05]), [-sr, 0, cr], '#1c0a0a'));
    P[2].forEach(([a, b]) => pip(R([s / 2 + .05, (b + .5) * s, a * s]), [cr, 0, sr], '#1c0a0a'));
  }

  /* ---------- scenen ---------- */
  const W2 = (sx, sy) => [sx - 500, sy - 500];          // spelplanens koordinater (0–1000) → världen
  function cellPos(i, k, n) {
    const b = RACK.cellBox(i); let x = b.x + b.w / 2, y = b.y + b.h / 2;
    if (b.side === 'b') y = b.y + b.h * .62; if (b.side === 't') y = b.y + b.h * .38; if (b.side === 'l') x = b.x + b.w * .38; if (b.side === 'r') x = b.x + b.w * .62;
    if (n > 1) { const wide = b.side === 'l' || b.side === 'r', cols = b.side === 'c' || wide ? 3 : 2, rows = Math.ceil(n / cols), col = k % cols, row = Math.floor(k / cols); x += (col - (cols - 1) / 2) * 30; y += (row - (rows - 1) / 2) * 32; }
    const w = W2(x, y); return [w[0], 2, w[1]];
  }
  const CAT = [-40, -150], CAS = [-165, 120, 285], UK = [252, -40];
  // Flygturen är en enda mjuk högersväng genom staden: in från väster mellan Domkyrkans torn, söderut längs Fyrisån, runt slottet
  // och Vasaborgen, norrut över Botaniska trädgården och sedan rakt fram längs Drottninggatan, Stora torget och Vaksalagatan,
  // över järnvägen (tåget passerar just då), genom hacket i UKK och upp i skyn.
  // p = kamerans läge, l = blickpunkt, v = fart (m/s)
  const KEYS = [
    { p: [-150, 470, 700], l: [-10, 0, 20], v: 95, cap: 'Rackarberg · Uppsala' },
    { p: [-400, 300, 420], l: [-60, 20, -40], v: 140 },
    { p: [-520, 178, 80], l: [-85, 50, -130], v: 122, cap: 'Domkyrkan · 118,7 m höga tornspiror' },
    { p: [-450, 118, -118], l: [-92, 78, -150], v: 84 },
    { p: [-330, 98, -149], l: [-92, 86, -150], v: 54 },
    { p: [-210, 91, -150], l: [-60, 88, -150], v: 38, cap: 'Mellan tornen' },
    { p: [-92, 89, -150], l: [40, 84, -150], v: 34 },
    { p: [-10, 92, -148], l: [120, 62, -118], v: 40 },
    { p: [62, 86, -118], l: [98, 40, 40], v: 50, cap: 'Fyrisån' },
    { p: [100, 72, -40], l: [60, 24, 170], v: 58 },
    { p: [98, 58, 60], l: [-30, 28, 236], v: 58 },
    { p: [66, 54, 150], l: [-120, 36, 252], v: 55, cap: 'Uppsala slott på Kasåsen' },
    { p: [6, 64, 246], l: [-160, 42, 280], v: 52 },
    { p: [-82, 78, 338], l: [-200, 26, 312], v: 52, cap: 'Vasaborgen' },
    { p: [-196, 86, 384], l: [-226, 26, 288], v: 56 },
    { p: [-310, 84, 330], l: [-214, 26, 226], v: 58, cap: 'Slottet från Botaniska trädgården' },
    { p: [-366, 78, 220], l: [-226, 26, 120], v: 60 },
    { p: [-370, 70, 110], l: [-226, 22, -10], v: 60 },
    { p: [-338, 62, 20], l: [-150, 20, -30], v: 58, cap: 'Carolina Rediviva' },
    { p: [-272, 55, -19], l: [-40, 14, -26], v: 56 },
    { p: [-190, 48, -24], l: [40, 10, -24], v: 52, cap: 'Drottninggatan' },
    { p: [-80, 40, -24], l: [150, 8, -24], v: 48 },
    { p: [30, 35, -24], l: [205, 12, -24], v: 41, cap: 'Stora torget' },
    { p: [118, 32.5, -24], l: [252, 24, -24], v: 35, cap: 'Järnvägen och Uppsala Konsert & Kongress' },
    { p: [186, 31.5, -24], l: [290, 31, -24], v: 31 },
    { p: [252, 31.5, -24], l: [350, 38, -24], v: 34, cap: 'Genom passagen' },
    { p: [306, 37, -24], l: [410, 60, -20], v: 50 },
    { p: [392, 84, -4], l: [500, 142, 70], v: 85, cap: 'Upp i skyn' },
    { p: [500, 210, 110], l: [380, 170, 270], v: 126 },
    { p: [520, 390, 340], l: [110, 60, 130], v: 140 },
    { p: [390, 560, 620], l: [0, 10, 0], v: 112 },
    { p: [214, 622, 820], l: [0, 10, 0], v: 52 }
  ];
  const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3_ = t2 * t; return [0, 1, 2].map(i => .5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3_)); };
  // utjämning med ett klockformat fönster (s i antal steg); ändarna förlängs rakt så att de inte dras inåt
  function smooth(A, s) { const R = Math.ceil(s * 3), w = []; let sum = 0; for (let i = -R; i <= R; i++) { const g = Math.exp(-i * i / (2 * s * s)); w.push(g); sum += g; } const n = A.length, vec = Array.isArray(A[0]);
    const at = i => i < 0 ? (vec ? A[0].map((v, k) => 2 * v - A[Math.min(n - 1, -i)][k]) : A[0]) : i >= n ? (vec ? A[n - 1].map((v, k) => 2 * v - A[Math.max(0, 2 * n - 2 - i)][k]) : A[n - 1]) : A[i];
    return A.map((_, i) => { let o = vec ? [0, 0, 0] : 0; for (let j = -R; j <= R; j++) { const v = at(i + j), g = w[j + R] / sum; if (vec) { o[0] += v[0] * g; o[1] += v[1] * g; o[2] += v[2] * g; } else o += v * g; } return o; }); }
  // banan räknas fram en gång: jämn form i rummet, mjuk fart, mjuk blick och lätt lutning i svängarna. En rad var 1/30 sekund.
  const FPS = 30; let FT = null;
  function track() {
    if (FT) return FT; const n = KEYS.length, K = j => KEYS[Math.max(0, Math.min(n - 1, j))], raw = [];
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 60; k++) { const u = k / 60, e = u * u * (3 - 2 * u); raw.push({ p: cr(K(i - 1).p, K(i).p, K(i + 1).p, K(i + 2).p, u), l: cr(K(i - 1).l, K(i).l, K(i + 1).l, K(i + 2).l, u), v: K(i).v + (K(i + 1).v - K(i).v) * e, i }); }
    raw.push({ p: K(n - 1).p, l: K(n - 1).l, v: K(n - 1).v, i: n - 1 });
    // jämna steg längs banan
    const DS = 2, P = [], L = [], S = [], I = []; let acc = 0, next = 0; for (let i = 1; i < raw.length; i++) { const a = raw[i - 1], b = raw[i], d = Math.hypot(...V.sub(b.p, a.p)); while (next <= acc + d) { const f = d ? (next - acc) / d : 0; P.push(V.lerp(a.p, b.p, f)); L.push(V.lerp(a.l, b.l, f)); S.push(a.v + (b.v - a.v) * f); I.push(a.i); next += DS; } acc += d; }
    const p2 = smooth(P, 9), l2 = smooth(L, 16), s2 = smooth(S, 22);
    // tid: samma tidssteg hela vägen
    const T = [0]; for (let i = 1; i < p2.length; i++) T.push(T[i - 1] + Math.hypot(...V.sub(p2[i], p2[i - 1])) / ((s2[i] + s2[i - 1]) / 2));
    const N = Math.floor(T[T.length - 1] * FPS), E = [], D = []; let j = 0; const caps = []; for (let k = 0; k <= N; k++) { const t = k / FPS; while (j < T.length - 2 && T[j + 1] < t) j++; const f = (t - T[j]) / (T[j + 1] - T[j]), e = V.lerp(p2[j], p2[j + 1], f); E.push(e); D.push(V.norm(V.sub(V.lerp(l2[j], l2[j + 1], f), e))); caps.push(I[Math.min(I.length - 1, j + 26)]); }
    const eye = smooth(E, 7), dir = smooth(D, 15).map(V.norm), roll = smooth(eye.map((e, k) => { const a = eye[Math.max(0, k - 6)], b = eye[Math.min(N, k + 6)], h = 6 / FPS, v = V.mul(V.sub(b, a), 1 / (2 * h)), ac = V.mul(V.add(V.sub(b, e), V.sub(a, e)), 1 / (h * h)), sp = Math.hypot(v[0], v[2]) || 1, lat = (ac[0] * -v[2] + ac[2] * v[0]) / sp; return -Math.max(-.12, Math.min(.12, Math.atan(lat / 9.8) * .17)); }), 26);
    return FT = { eye, dir, roll, cap: caps, dur: N / FPS };
  }
  const DUR = track().dur;
  function flightAt(s) { const F = track(), x = Math.max(0, Math.min(F.eye.length - 1.001, s * FPS)), i = Math.floor(x), u = x - i, g = (A, j) => A[Math.max(0, Math.min(A.length - 1, j))], c = A => cr(g(A, i - 1), g(A, i), g(A, i + 1), g(A, i + 2), u), p = c(F.eye), d = V.norm(c(F.dir)); return { p, d, l: V.add(p, V.mul(d, 100)), roll: F.roll[i] + (g(F.roll, i + 1) - F.roll[i]) * u, i: F.cap[i] }; }
  // tidpunkten då flygturen korsar järnvägen: då passerar tåget rakt under
  const TRAIN_T = (() => { const x = RAIL(AXIS); for (let s = DUR * .4; s < DUR; s += .05) { const p = flightAt(s).p; if (p[0] > x - 14 && Math.abs(p[2] - AXIS) < 12 && p[1] < 45) return s; } return DUR * .7; })();
  let hs3 = null, hsGid = null, hsT = {}, flyT0 = 0, orbit = { a: .25, e: .62, r: 1050, auto: true, last: 0, tgt: [0, 10, 0], follow: false }, curCap = '', capEl = null, tokAnim = {}, tNow = 0, camNow = null, blend = null, flew = false;

  SC.rack3d = (opt) => {
    const sun = (() => { const az = -68 * PI / 180, el = 17 * PI / 180; return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]; })();
    const cfg = { fov: 58, eye: [0, 640, 760], look: [0, 0, 0], light: sun, skyLight: sun, lightC: [1.05, .74, .52], ambSky: [.26, .24, .36], ambGnd: [.1, .08, .1],
      top: [.07, .09, .26], hor: [.86, .52, .46], gnd: [.98, .60, .50], glowC: [1, .55, .32], stars: .35, moon: sun, moonC: [1, .86, .6], moonR: .035,
      cl: [1, 1.2, .012, .34], clC: [.98, .72, .66], fogC: [.62, .46, .52], haze: [.95, .55, .3], fog: [.00042, .0018, 0, .9], em: 1.5, glowK: 1.1, bloom: 1, grade: [1.13, .97, 1.06, .5], skyRes: .45, skyEvery: 1,
      shadow: { c: [0, 0, 0], r: 500, res: 2048 }, chunk: 120, hzC: [1.04, .62, .52], minMs: 15, moves: true };
    return { cfg, tex: opt.tex || null, tex1: groundTex(), defs: ['MOON', 'SUNDISC', 'CLOUDS', 'SHADOW', 'CITY'].concat(opt.tex ? ['TEX0'] : []),
      water: { y: 0, deep: [.05, .075, .115], wv: [.05, .22, .006, .36], ext: [-40, 112, -360, 360] },
      statics(M, L) {
        OB.length = 0;
        // bordet, ramen och spelplanens rutor (bilden på ovansidan)
        for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) q(M, [i * 900, -40, j * 900], [i * 900 + 900, -40, j * 900], [i * 900 + 900, -40, j * 900 + 900], [i * 900, -40, j * 900 + 900], '#8a6246', 8, [0, 1, 0]);
        M.box(0, -14, 0, 1000, 7, 1000, '#efe6cf', 0, 2);                       // ovansidan på -7: under åbotten (-3,2) och vattnet (0)
        for (const [x, z, w, d] of [[0, -507, 1028, 14], [0, 507, 1028, 14], [-507, 0, 14, 1000], [507, 0, 14, 1000]]) M.box(x, -14, z, w, 20, d, '#7c4a1e', 8, 3);
        const top = (x0, x1, z0, z1) => { const uv = (x, z) => [(x + 500) / 1000, (z + 500) / 1000, 0], y = 2.02, m = opt.tex ? 10 : 0, cA = opt.tex ? null : '#f6f0df';
          const v = (x, z) => M.v([x, y, z], [0, 1, 0], cA ? C(cA) : uv(x, z), m, 0);
          const step = 50; for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) { const xa = x, xb = Math.min(x1, x + step), za = z, zb = Math.min(z1, z + step); M.need(6); v(xa, za); v(xa, zb); v(xb, zb); v(xa, za); v(xb, zb); v(xb, za); } };
        top(-500, 500, -500, -360); top(-500, 500, 360, 500); top(-500, -360, -360, 360); top(360, 500, -360, 360);
        // staden i mitten
        const PL = plan(); WGL.terrain(M, -360, 360, -360, 360, 150, 150, H, paint);
        // kajer i sten längs ån (raka kanter mot vattnet)
        for (let z = -360; z < 360; z += 4) { const z1 = Math.min(360, z + 4), a0 = RIV(z), a1 = RIV(z1);
          for (const sd of [-1, 1]) { const x0 = a0 + sd * 13, x1 = a1 + sd * 13, n = [-sd, 0, 0];
            q(M, [x0, -3.5, z], [x1, -3.5, z1], [x1, 2.3, z1], [x0, 2.3, z], '#8d877d', 12, n, 80);
            q(M, [x0, 2.3, z], [x1, 2.3, z1], [x1 + sd * 13, 2.3, z1], [x0 + sd * 13, 2.3, z], '#aaa396', 16, [0, 1, 0], 81);
            q(M, [x0, 2.34, z], [x1, 2.34, z1], [x1 + sd * .8, 2.34, z1], [x0 + sd * .8, 2.34, z], '#c9c2b4', 0, [0, 1, 0], 81); } }
        for (const z of [-262, -150, 92, 262]) bridge(M, z, 10); bridge(M, AXIS, 15);
        for (const z of [-104, 244]) M.box(RIV(z), -3.4, z, 27, 3.9, 1.6, '#7d766c', 0, 0);       // Kvarnfallet och Islandsfallet: låga dämmen
        cathedral(M, CAT[0], CAT[1], 2); universitet(M, -238, -150, 2); gustavianum(M, -150, -188, 2); trefaldighet(M, -86, -80); carolina(M, -236, AXIS);
        const yc = 2 + HILL(CAS[0], (CAS[1] + CAS[2]) / 2); castle(M, CAS[0], CAS[1], CAS[2], yc);
        vasaborgen(M, -218, 322, 2 + HILL(-218, 322) - 1.5); botaniska(M); flustret(M, 24, 222); ukk(M, UK[0], UK[1], 2); frode(M); station(M); railway(M); torg(M, 304, -66, 5, 6, 8, 10, 3); torg(M, 124, -9, 5, 2, 8, 17, 8);
        bld(M, 20, 33, -122, -88 - 22, 3, 2, 51, { fh: 3.6, roof: 0, rh: 5 });                    // kvarnhuset vid fallet
        for (const h of PL.houses) house(M, h); PL.trees.forEach(([x, z, h, k], i) => tree(M, x, H(x, z), z, h, k, i));
        const rc = rng(61), CARS = ['#3c4148', '#8d9298', '#d8d8d4', '#5b2f2c', '#2f4257', '#777063']; const park = (x, z, ry) => { const c = CARS[Math.floor(rc() * 6)], y = H(x, z); M.box(x, y + .35, z, 4.3, .75, 1.8, c, 5, 0, ry); M.box(x + Math.cos(ry) * -.2, y + 1.1, z + Math.sin(ry) * -.2, 2.3, .6, 1.6, '#1d242c', 5, 0, ry); };
        for (let z = -330; z < 330; z += 6.2) { if (Math.abs(z - AXIS) < 30 || rc() < .55) continue; const f = (RAIL(z + 1) - RAIL(z - 1)) / 2; park(RAIL(z) - 21.2, z, Math.atan2(1, f)); } for (let x = -185; x < 30; x += 6.4) { if (Math.abs(x + 128) < 9 || Math.abs(x + 56) < 9 || Math.abs(x + 32) < 8 || rc() < .5) continue; park(x, AXIS + (rc() < .5 ? -6.9 : 6.9), 0); }
        // korthögarna och gatlyktor vid ån
        cardPile(M, -300, -300, 2, '#f59e0b', 'ch'); cardPile(M, 300, 300, 2, '#2563eb', 'cm'); obB(-334, -266, 0, 21, -322, -278, 'korten'); obB(266, 334, 0, 21, 278, 322, 'korten');
        for (let z = -320; z <= 320; z += 32) for (const sd of [-1, 1]) { const x = RIV(z) + sd * 24.5; M.tube([x, 2, z], [x, 7.4, z], .14, .1, '#26302c', 0, 0, 5); M.sphere([x, 7.7, z], .42, '#ffd9a0', 2, 0, 5); if (sd < 0 && z % 64 === 0 && L.length < 9) L.push([[x, 7.7, z], [1, .75, .45], 2.2, .02]); }
      },
      update(t, D, PB, L, cam, st) {
        tNow = t; const g = (typeof G !== 'undefined' && G && G.kind === 'rack') ? G : null;
        // kajflocken över slottet: cirklar, svänger in och ut, slår med vingarna eller glider
        for (let i = 0; i < 22; i++) { const sp = .32 + (i % 5) * .035, ph = i * 2.39, rad = 34 + (i % 6) * 9 + Math.sin(t * .23 + i) * 10, a = t * sp * (i % 7 === 3 ? -1 : 1) + ph;
          const cxb = CAS[0] + Math.sin(t * .11 + i * .7) * 14, czb = (CAS[1] + CAS[2]) / 2 + 20 + Math.cos(t * .09 + i) * 30;
          const pos = [cxb + Math.cos(a) * rad, 76 + (i % 4) * 6 + Math.sin(t * .8 + i * 1.3) * 6, czb + Math.sin(a) * rad * 1.35];
          const dir = (i % 7 === 3 ? -1 : 1), yaw = Math.atan2(Math.cos(a) * rad * 1.35 * dir, -Math.sin(a) * rad * dir), glide = Math.sin(t * .9 + i * 1.7) > .35;
          jackdaw(D, pos, yaw, glide ? .12 + Math.sin(t * 2 + i) * .05 : Math.sin(t * 11 + i * 1.9) * .75, 3.6); }
        if ((curCap === 'Uppsala slott på Kasåsen' || curCap === 'Slottet från Botaniska trädgården') && t - lastKja > .5 + Math.random() * 1.4) { lastKja = t; kja(); }
        for (const [z0, n, w] of FOAM) for (let i = 0; i < n; i++) { const ph = (i * .618 + t * .09) % 1, z = z0 - 10 + ph * 34, x = RIV(z) + Math.sin(i * 12.9898) * w * .5 + Math.sin(t * 1.3 + i) * .8, a = Math.sin(ph * PI);
          PB.add([x, .25 + (i % 3) * .1, z], [.95, .97, 1, .85 * a], 2.6 + (i % 4) * 1.1); }
        // kameran: flygturen, och därefter fri kamera. Växlingen mellan dem glider alltid mjukt.
        const s = t - flyT0, inF = s < DUR; let cap = '', eye, dir, roll = 0;
        if (inF) { const f = flightAt(Math.max(0, s)); eye = f.p; dir = f.d; roll = f.roll; for (let k = f.i; k >= 0; k--) if (KEYS[k].cap) { cap = KEYS[k].cap; break; } orbit.last = t; flew = true; }
        else { const dt = Math.min(.1, t - (orbit.last || t)); orbit.last = t;
          if (flew) { flew = false; const e = flightAt(DUR).p; if (!blend) { orbit.a = Math.atan2(e[0], e[2]); orbit.r = Math.hypot(e[0], e[1] - 10, e[2]); orbit.e = Math.asin((e[1] - 10) / orbit.r); orbit.tgt = [0, 10, 0]; orbit.sp = 0; } }
          if (orbit.auto) { orbit.sp = Math.min(.03, (orbit.sp == null ? .03 : orbit.sp) + dt * .008); orbit.a -= orbit.sp * dt; }
          if (orbit.follow && g && tokAnim[g.cur] && tokAnim[g.cur].p) { const tp = tokAnim[g.cur].p, k = Math.min(1, dt * 2.5); orbit.tgt = [orbit.tgt[0] + (tp[0] - orbit.tgt[0]) * k, 10, orbit.tgt[2] + (tp[2] - orbit.tgt[2]) * k]; }
          const e = orbit.e, r = orbit.r, T = orbit.tgt; eye = safe([T[0] + Math.sin(orbit.a) * Math.cos(e) * r, T[1] + Math.sin(e) * r, T[2] + Math.cos(orbit.a) * Math.cos(e) * r], 1.5); dir = V.norm(V.sub(T, eye)); }
        if (blend) { if (blend.t == null) blend.t = t; const u = Math.min(1, (t - blend.t) / 1.5), k = u * u * u * (u * (u * 6 - 15) + 10); eye = V.lerp(blend.eye, eye, k); eye[1] += Math.sin(k * PI) * blend.lift; dir = V.norm(V.lerp(blend.dir, dir, k)); roll = blend.roll * (1 - k) + roll * k; if (u >= 1) blend = null; }
        camNow = { eye, dir, roll }; st.S.cfg.eye = eye; st.S.cfg.look = V.add(eye, dir); st.S.cfg.roll = roll;
        if (ov && ov._fly !== inF) { ov._fly = inF; ov.classList.toggle('flying', inF); }
        // tågen: ett norrgående som passerar under kameran just när flygturen korsar järnvägen, och ett södergående på andra sidan perrongen
        if (st.put) { const train = (zf, tr, dirz, cars) => { for (let i = 0; i < cars; i++) { const z = zf - dirz * (13 + i * 25.4), x = RAIL(z) + TRK[tr]; if (Math.abs(z) > 339) continue; const k = (RAIL(z + 1) - RAIL(z - 1)) / 2, front = i === 0 || i === cars - 1; st.put(car(front), [x, 1.65, z], i === cars - 1 && front ? Math.atan2(-dirz, -k * dirz) : Math.atan2(dirz, k * dirz), 1.12); } if (Math.abs(zf) < 335) L.push([[RAIL(zf) + TRK[tr], 5, zf + dirz * 6], [1, .9, .7], 2.6, .02]); };
          const P1 = 74, ph = ((t - flyT0 - TRAIN_T) % P1 + P1) % P1, a = ph > P1 / 2 ? ph - P1 : ph; if (Math.abs(a) < 34) train(AXIS - 14 - a * 17, 2, -1, 4);
          const P2 = 96, q2 = ((t - flyT0 - TRAIN_T + 17) % P2 + P2) % P2; let zz; if (q2 < 24) { const u = 1 - q2 / 24; zz = 146 - 520 * Math.pow(u, 1.8); } else if (q2 < 38) zz = 146; else { const u = (q2 - 38) / 26; zz = 146 + 360 * u * u; } if (zz < 440) train(zz, 1, 1, 4);
          for (const [o, d2, v, off] of [[-2.6, -1, 9, 0], [2.6, 1, 8, 190]]) { const len = 380, u = ((t * v + off) % len) / len, x = d2 > 0 ? -190 + u * len : 190 - u * len, y = Math.max(-3.1, deckY(x, AXIS + o)), dy = Math.max(-3.1, deckY(x + 3, AXIS + o)); st.put(bus(), [x, Math.max(y, (y + dy) / 2) + .02, AXIS + o], d2 > 0 ? 0 : PI, 1.05 * Math.max(.01, sm(-190, -178, x))); } }
        if (cap !== curCap) { curCap = cap; if (capEl) { capEl.textContent = cap; capEl.classList.toggle('on', !!cap); } }
        if (!g) return;
        // hus, hotell och ägarnas brickor (hsT: när en ruta fick fler hus)
        if (!hs3 || hsGid !== g.id) { hs3 = g.hs.slice(); hsGid = g.id; hsT = {}; } else { for (let i = 0; i < 40; i++) if (g.hs[i] > hs3[i]) hsT[i] = t; hs3 = g.hs.slice(); }
        const sp = RACK.SP(g);
        for (let i = 0; i < 40; i++) { const o = g.own[i]; if (o < 0) continue; const b = RACK.cellBox(i), vert = b.side === 'b' || b.side === 't';
          const band = b.side === 'b' ? [b.x + b.w / 2, b.y + 13] : b.side === 't' ? [b.x + b.w / 2, b.y + b.h - 13] : b.side === 'l' ? [b.x + b.w - 13, b.y + b.h / 2] : [b.x + 13, b.y + b.h / 2];
          const outer = b.side === 'b' ? [b.x + b.w - 13, b.y + b.h - 13] : b.side === 't' ? [b.x + 13, b.y + 13] : b.side === 'l' ? [b.x + 13, b.y + b.h - 13] : [b.x + b.w - 13, b.y + 13];
          const ow = W2(outer[0], outer[1]); M_disc(D, [ow[0], 2.1, ow[1]], 8, g.mort[i] ? '#64748b' : (TOKCOL[RACK.tokIdx(g, o)] || '#94a3b8'));
          const hs = g.hs[i]; if (!hs) continue; const bw = W2(band[0], band[1]);
          // nybyggt: det senaste huset/hotellet faller ner från himlen och landar i ett dammoln
          const age = hsT[i] != null ? t - hsT[i] : 9, drop = age < .9 ? (1 - age / .9) ** 2 * 90 : 0;
          if (age > .8 && age < 1.8) for (let k = 0; k < 18; k++) { const a = k / 18 * PI * 2 + i, rr = 8 + (age - .8) * 26; PB.add([bw[0] + Math.cos(a) * rr, 3 + (age - .8) * 4, bw[1] + Math.sin(a) * rr], [.85, .8, .72, .7 * (1.8 - age)], 5 + (age - .8) * 8); }
          if (hs === 5) { const y5 = drop; D.box(bw[0], 2 + y5, bw[1], vert ? 34 : 16, 12, vert ? 16 : 34, '#dc2626', 5, 0); gable(D, bw[0] - (vert ? 17 : 8), bw[0] + (vert ? 17 : 8), bw[1] - (vert ? 8 : 17), bw[1] + (vert ? 8 : 17), 14 + y5, 20 + y5, '#991b1b', vert, .6, '#dc2626'); }
          else for (let k = 0; k < hs; k++) { const off = (k - (hs - 1) / 2) * 18, x = bw[0] + (vert ? off : 0), z = bw[1] + (vert ? 0 : off);
            const yk = k === hs - 1 ? drop : 0; D.box(x, 2 + yk, z, 12, 8, 12, '#22c55e', 5, 0); gable(D, x - 6, x + 6, z - 6, z + 6, 10 + yk, 15 + yk, '#15803d', vert, .5, '#22c55e'); } }
        // tärningarna
        if (g.roll) { die(D, 20, 310, 2, g.roll.d[0], 22, .3); die(D, 58, 300, 2, g.roll.d[1], 22, -.25); }
        // pjäserna: går ruta för ruta när de flyttar
        g.names.forEach((_, s2) => { const tki = RACK.tokIdx(g, s2); if (g.out[s2] || tki < 0) return;
          const here = g.names.map((_, k) => k).filter(k => !g.out[k] && g.pos[k] === g.pos[s2]), k = here.indexOf(s2);
          const A = tokAnim[s2] || (tokAnim[s2] = { cell: g.pos[s2], p: cellPos(g.pos[s2], k, here.length), t: t });
          if (A.cell !== g.pos[s2] && !A.path) { const path = []; let c = A.cell; const fwd = (g.pos[s2] - c + 40) % 40; if (fwd > 0 && fwd <= 12) for (let j = 1; j <= fwd; j++) path.push((c + j) % 40); else path.push(g.pos[s2]); A.path = path; A.pi = 0; A.t = t; A.from = A.p; }
          let pos = A.p, hop = 0;
          if (A.path) { const per = .24, f = Math.min(1, (t - A.t) / per), dst = A.path[A.pi] === g.pos[s2] && A.pi === A.path.length - 1 ? cellPos(g.pos[s2], k, here.length) : cellPos(A.path[A.pi], 0, 1);
            pos = V.lerp(A.from, dst, f); hop = Math.sin(PI * f) * 14;
            if (f >= 1) { A.from = dst; A.pi++; A.t = t; if (A.pi >= A.path.length) { A.path = null; A.cell = g.pos[s2]; A.p = dst; } } }
          else A.p = pos = cellPos(g.pos[s2], k, here.length);
          if (!tokMesh['k' + tki]) tokMesh['k' + tki] = tokenModel(tki, TOKCOL[tki]);
          const turn = g.cur === s2 && !g.over ? Math.sin(t * 3) * .25 : 0;
          { const at = [pos[0], pos[1] + hop + (turn ? 2 + Math.sin(t * 4) * 2 : 0), pos[2]]; if (st.put) st.put(tokMesh['k' + tki], at, .6 + turn, 1.45); else WGL.parts.put(D, tokMesh['k' + tki], at, .6 + turn, 0, 0, 1.45); }
          if (g.cur === s2 && !g.over) L.push([[pos[0], 40, pos[2]], [1, .85, .6], 3, .004]); });
      }
    };
  };
  function M_disc(D, c, r, col) { D.tube([c[0], c[1], c[2]], [c[0], c[1] + 1.2, c[2]], r, r, col, 5, 0, 14); disc(D, [c[0], c[1] + 1.2, c[2]], [0, 1, 0], r, col, 5, 14); }

  /* ---------- spelplanens bild (rutorna) ---------- */
  let texCache = null, texKey = '';
  async function makeTex() {
    if (typeof G === 'undefined' || !G || G.kind !== 'rack') return null;
    const key = (G.theme || 'uppsala') + '|' + JSON.stringify(G.cn || {}); if (texCache && texKey === key) return texCache;
    let font = null; try { const b = await (await fetch('fonts/fredoka-600.woff2')).blob(); font = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(b); }); } catch (e) {}
    const svg = RACK.boardTexSVG(G, font), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try { const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
      const cv = document.createElement('canvas'); cv.width = cv.height = 2048; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, 2048, 2048); texCache = cv; texKey = key; return cv; }
    catch (e) { return null; } finally { URL.revokeObjectURL(url); }
  }

  /* ---------- vyn: helskärm ovanpå spelet ---------- */
  let ov = null;
  async function open() {
    if (ov || !ok()) return; unlockAudioSafe();
    ov = document.createElement('div'); ov.id = 'rbfly';
    ov.innerHTML = `<div class="rbf3"></div><div class="rbfui"></div><div class="rbfcap"></div><div class="rbfskip">Tryck för att spela</div><button class="rbfx" aria-label="Stäng">✕</button>
      <div class="rbftools"><button data-rbf="again" aria-label="Flyg igen">🎬</button><button data-rbf="top" aria-label="Ovanifrån">⬆️</button><button data-rbf="follow" aria-label="Följ den som har turen">📍</button><button data-rbf="in" aria-label="Zooma in">＋</button><button data-rbf="out" aria-label="Zooma ut">－</button></div>
      <div class="rbfhint">Dra för att flytta · nyp för att zooma · två fingrar vrider</div><div class="rbfload">Bygger Uppsala i 3D …</div>`;
    document.body.appendChild(ov); document.body.classList.add('rbfly-on'); capEl = ov.querySelector('.rbfcap');
    const tex = await makeTex(); if (!ov) return;
    let okm = false; try { okm = WGL.mount(ov.querySelector('.rbf3'), 'rack3d', { tex, paused: () => false, onLost: () => close() }); } catch (e) { console.warn('rbfly', e); }
    ov.querySelector('.rbfload').remove();
    if (!okm) { toast('3D-vyn gick inte att starta på den här enheten'); close(); return; }
    flyT0 = .6; tokAnim = {}; camNow = blend = null; flew = false; orbit = { a: .25, e: .62, r: 1050, auto: true, last: 0, tgt: [0, 10, 0], follow: false };
    bindControls(ov.querySelector('.rbf3'));
    sync();
  }
  function glide() { if (camNow) { const e = camNow.eye; blend = { eye: e.slice(), dir: camNow.dir.slice(), roll: camNow.roll || 0, lift: e[1] < 130 ? 60 : 0, t: null }; } }
  function endFlight() { if (tNow - flyT0 < DUR) { glide(); flyT0 = tNow - DUR; flew = false; orbit.a = .25; orbit.e = .72; orbit.r = 980; orbit.tgt = [0, 10, 0]; } orbit.auto = false; }
  function bindControls(el) {
    const ptr = new Map(); let g0 = null;
    const two = () => { const [a, b] = [...ptr.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), ang: Math.atan2(b[1] - a[1], b[0] - a[0]), mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; };
    const pan = (dx, dy) => { const k = orbit.r * .0016 * (900 / Math.max(500, el.clientHeight)), ca = Math.cos(orbit.a), sa = Math.sin(orbit.a);
      // skärmens höger = (cos a, 0, -sin a), framåt in i bilden = (-sin a, 0, -cos a)
      orbit.tgt = [Math.max(-560, Math.min(560, orbit.tgt[0] - dx * k * ca - dy * k * sa)), 10, Math.max(-560, Math.min(560, orbit.tgt[2] + dx * k * sa - dy * k * ca))];
      orbit.follow = false; mark(); };
    el.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY, e.button, e.shiftKey]); try { el.setPointerCapture(e.pointerId); } catch (x) {} endFlight(); if (ptr.size === 2) g0 = two(); });
    el.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY, p[2], p[3]]);
      if (ptr.size >= 2) { const g1 = two(); if (g0) { orbit.r = Math.max(45, Math.min(1700, orbit.r * g0.d / Math.max(1, g1.d))); orbit.a -= (g1.ang - g0.ang); orbit.e = Math.max(.12, Math.min(1.45, orbit.e + (g1.my - g0.my) * .004)); } g0 = g1; return; }
      if (p[2] === 2 || p[3]) { orbit.a -= dx * .006; orbit.e = Math.max(.12, Math.min(1.45, orbit.e + dy * .004)); return; }
      pan(dx, dy); });
    const up = e => { ptr.delete(e.pointerId); g0 = ptr.size === 2 ? two() : null; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', e => { e.preventDefault(); endFlight(); orbit.r = Math.max(45, Math.min(1700, orbit.r * (1 + e.deltaY * .0012))); }, { passive: false });
  }
  function mark() { if (!ov) return; const f = ov.querySelector('[data-rbf=follow]'); if (f) f.classList.toggle('on', orbit.follow); }
  // spelet i 3D-vyn: samma spelare, panel och knappar som på den vanliga spelplanen
  function sync() { if (!ov || typeof RACK === 'undefined' || !RACK.ui) return; if (typeof view !== 'undefined' && (view !== 'game' || !G || G.kind !== 'rack')) { close(); return; } const u = ov.querySelector('.rbfui'); if (!u) return;
    try { u.innerHTML = RACK.ui(); } catch (e) {} }
  function close() {
    if (!ov) return; try { WGL.unmount(); } catch (e) {} ov.remove(); ov = null; capEl = null; document.body.classList.remove('rbfly-on');
    try { if (typeof STYLE !== 'undefined' && STYLE.resky) STYLE.resky(); } catch (e) {}
  }
  function unlockAudioSafe() { try { if (typeof unlockAudio === 'function') unlockAudio(); } catch (e) {} }
  document.addEventListener('click', e => {
    if (!ov) return; if (e.target.closest('.rbfx')) { close(); return; }
    const b = e.target.closest('[data-rbf]'); if (!b) return;
    const v = b.dataset.rbf;
    if (v === 'again') { glide(); if (blend) blend.lift = 0; flyT0 = tNow; return; }
    endFlight(); glide(); if (blend) blend.lift = 0;
    if (v === 'top') { orbit.e = 1.42; orbit.r = 1150; orbit.tgt = [0, 10, 0]; orbit.a = 0; orbit.follow = false; }
    if (v === 'follow') { orbit.follow = !orbit.follow; if (orbit.follow) { orbit.r = Math.min(orbit.r, 320); orbit.e = Math.min(orbit.e, .75); } }
    if (v === 'in') orbit.r = Math.max(45, orbit.r * .7); if (v === 'out') orbit.r = Math.min(1700, orbit.r / .7);
    mark();
  });
  document.addEventListener('keydown', e => { if (ov && e.key === 'Escape') close(); });
  window.addEventListener('popstate', () => { if (ov) close(); });

  const st = document.createElement('style'); st.textContent = `
#rbfly{position:fixed;inset:0;z-index:9000;background:#120c1c}
#rbfly .rbf3{position:absolute;inset:0;touch-action:none}
#rbfly .rbf3 canvas{width:100%;height:100%;display:block}
#rbfly .rbfx{position:absolute;top:max(12px,env(safe-area-inset-top));right:12px;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(8,12,28,.55);color:#fff;font-size:20px;cursor:pointer}
#rbfly .rbftools{position:absolute;right:10px;top:calc(max(12px,env(safe-area-inset-top)) + 110px);display:flex;flex-direction:column;gap:7px}
#rbfly .rbftools button{width:42px;height:42px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(8,12,28,.6);color:#fff;font:inherit;font-size:18px;cursor:pointer}
#rbfly .rbftools button.on{background:rgba(245,158,11,.75);border-color:#fbbf24}
#rbfly .rbfhint{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(max(10px,env(safe-area-inset-bottom)) + 2px);font-size:11px;color:rgba(255,255,255,.55);white-space:nowrap;pointer-events:none;display:none}
#rbfly .rbfui{position:absolute;left:8px;right:8px;top:max(8px,env(safe-area-inset-top));bottom:max(8px,env(safe-area-inset-bottom));pointer-events:none;display:flex;flex-direction:column;justify-content:space-between}
#rbfly .rbfui > *{pointer-events:auto}
#rbfly .rbfui,#rbfly .rbftools{transition:opacity .5s}
#rbfly.flying .rbfui,#rbfly.flying .rbftools{opacity:0}
#rbfly.flying .rbfui,#rbfly.flying .rbfui > *,#rbfly.flying .rbftools{pointer-events:none}
#rbfly .rbfskip{position:absolute;left:50%;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 6px);transform:translateX(-50%);padding:8px 16px;border-radius:999px;background:rgba(8,12,28,.42);color:rgba(255,255,255,.88);font-family:Fredoka,system-ui;font-weight:500;font-size:14px;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .5s}
#rbfly.flying .rbfskip{opacity:1}
#rbfly .rbfui .rbhead{margin:0 52px 0 0}
#rbfly .rbfbot{display:flex;flex-direction:column;gap:6px;max-width:520px;width:100%;margin:0 auto}
#rbfly .rbfbot .rbpanel{max-height:34vh;background:rgba(10,16,36,.8)}
#rbfly .rbfbot .rbbar{margin:0}
#rbfly .rbfd{font-family:Fredoka,system-ui;font-weight:600;color:#fde7c7;font-size:14px;margin-right:4px}
#rbfly .rbfcap.rbfcap{top:calc(max(12px,env(safe-area-inset-top)) + 64px)}
body.rbfly-on #modal{z-index:9600}
body.rbfly-on #toasts,body.rbfly-on .toasts{z-index:9700}
#rbfly .rbfcap{position:absolute;left:50%;top:max(18px,env(safe-area-inset-top));transform:translate(-50%,-8px);padding:8px 16px;border-radius:999px;background:rgba(8,12,28,.5);color:#fde7c7;font-family:Fredoka,system-ui;font-weight:600;letter-spacing:.5px;font-size:15px;opacity:0;transition:opacity .6s,transform .6s;white-space:nowrap;pointer-events:none}
#rbfly .rbfcap.on{opacity:1;transform:translate(-50%,0)}
#rbfly .rbfload{position:absolute;inset:0;display:grid;place-items:center;color:#fde7c7;font-family:Fredoka,system-ui;font-size:18px}
`; document.head.appendChild(st);

  // kontroll: går flygturen någonstans in i en byggnad (utan knuffen)? [{ s, n }]
  function check(m) { const out = []; for (let s = 0; s < DUR; s += .01) { const p = flightAt(s).p; for (const o of OB) if (inside(o, p, m)) { out.push({ s: +s.toFixed(2), n: o.n, p: p.map(v => Math.round(v)) }); break; }
      const gy = Math.abs(p[0]) < 360 && Math.abs(p[2]) < 360 ? H(p[0], p[2]) : 2; if (p[1] < gy + m) out.push({ s: +s.toFixed(2), n: 'marken', p: p.map(v => Math.round(v)) }); } return out; }
  return { ok, open, close, sync, _keys: KEYS, _seek: s => { blend = null; flyT0 = tNow - s; }, _dur: DUR, _at: flightAt, _train: TRAIN_T, _plan: plan, _cam: () => camNow, _rail: RAIL, _check: check, _orbit: () => orbit };
})();

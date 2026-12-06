/* =====================================================================
   rbfly.js – Rackarberg i 3D: spelplanen som ett bord med Uppsala i mitten
   • Spelplanens rutor är en bild (samma rutor som i 2D) på en tjock skiva med träram.
   • Mitten är staden i skala 1:1 i meter (avstånden är ihoptryckta så att allt får plats):
     Domkyrkan (118,95 m lång, tornspiror 118,7 m, takryttare 79 m), Universitetshuset,
     Gustavianum, Fyrisån med broar, Uppsala slott på Kasåsen med de runda tornen,
     Vasaborgens ruiner, kvarteren öster om ån och Uppsala Konsert & Kongress –
     en spegelblank metallkristall som är kluven lodrätt och vågrätt.
   • Pjäserna, husen, hotellen, tärningarna och korthögarna är 3D-modeller som följer spelet.
   • Flygturen: mellan Domkyrkans torn, över slottet och Vasaborgen, genom passagen i UKK
     och upp i skyn. Sedan kan man snurra runt spelplanen med fingret.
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
  // sadeltak: nock längs x (alongX) eller z
  function gable(M, x0, x1, z0, z1, y, yr, col, alongX, o, wall) {
    o = o == null ? .8 : o;
    if (alongX) { const zc = (z0 + z1) / 2, A = [x0 - o, y, z0 - o], B = [x1 + o, y, z0 - o], Cc = [x1 + o, y, z1 + o], D = [x0 - o, y, z1 + o], R0 = [x0 - o, yr, zc], R1 = [x1 + o, yr, zc];
      q(M, A, B, R1, R0, col, 0, [0, 1, -1]); q(M, D, Cc, R1, R0, col, 0, [0, 1, 1]);
      if (wall) { t3(M, [x0, y, z0], [x0, y, z1], [x0, yr - .5, zc], wall, 0, [-1, 0, 0]); t3(M, [x1, y, z0], [x1, y, z1], [x1, yr - .5, zc], wall, 0, [1, 0, 0]); } }
    else { const xc = (x0 + x1) / 2, A = [x0 - o, y, z0 - o], B = [x0 - o, y, z1 + o], Cc = [x1 + o, y, z1 + o], D = [x1 + o, y, z0 - o], R0 = [xc, yr, z0 - o], R1 = [xc, yr, z1 + o];
      q(M, A, B, R1, R0, col, 0, [-1, 1, 0]); q(M, D, Cc, R1, R0, col, 0, [1, 1, 0]);
      if (wall) { t3(M, [x0, y, z0], [x1, y, z0], [xc, yr - .5, z0], wall, 0, [0, 0, -1]); t3(M, [x0, y, z1], [x1, y, z1], [xc, yr - .5, z1], wall, 0, [0, 0, 1]); } }
  }
  // valmat tak (pyramid över en rektangel)
  function hip(M, cx, cz, w, d, y, h, col) { const A = [cx - w / 2, y, cz - d / 2], B = [cx + w / 2, y, cz - d / 2], Cc = [cx + w / 2, y, cz + d / 2], D = [cx - w / 2, y, cz + d / 2], k = Math.min(w, d) / 2,
    R0 = w >= d ? [cx - w / 2 + k, y + h, cz] : [cx, y + h, cz - d / 2 + k], R1 = w >= d ? [cx + w / 2 - k, y + h, cz] : [cx, y + h, cz + d / 2 - k];
    if (w >= d) { q(M, A, B, R1, R0, col, 0, [0, 1, -1]); q(M, D, Cc, R1, R0, col, 0, [0, 1, 1]); t3(M, A, D, R0, col, 0, [-1, 1, 0]); t3(M, B, Cc, R1, col, 0, [1, 1, 0]); }
    else { q(M, A, D, R1, R0, col, 0, [-1, 1, 0]); q(M, B, Cc, R1, R0, col, 0, [1, 1, 0]); t3(M, A, B, R0, col, 0, [0, 1, -1]); t3(M, D, Cc, R1, col, 0, [0, 1, 1]); } }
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
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const HILL = (x, z) => 23 * Math.exp(-(((x + 165) / 82) ** 2) - (((z - 205) / 165) ** 4));   // Kasåsen: en mjuk ås i nord–sydlig riktning
  function H(x, z) {
    let h = 2 + HILL(x, z);
    const d = Math.abs(x - RIV(z)); h = h * sm(14.5, 15.5, d) + (-3.2) * (1 - sm(14.5, 15.5, d));      // åfåran med raka kajer (kajpromenaden täcker kanten)
    const edge = Math.min(360 - Math.abs(x), 360 - Math.abs(z)); return 2 + (h - 2) * sm(4, 26, edge);
  }
  function paint(p, n) {
    const x = p[0], z = p[2], d = Math.abs(x - RIV(z)), hl = HILL(x, z);
    if (p[1] < .6) return [[.3, .29, .26], 0, 0];                                        // åbotten
    if (hl > 2.5) { const g = .86 + .14 * Math.sin(x * .07) * Math.cos(z * .05); return [[.33 * g, .5 * g, .25 * g], 4, 0]; }   // slottsbacken
    return [[.66, .63, .58], 0, 0];                                                     // stenlagt och grusat (samma ton överallt: inga taggiga färggränser)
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
  const FOAM = [[-262, 70, 26], [-72, 60, 26], [108, 60, 26], [248, 70, 26], [330, 90, 30]];

  /* ---------- byggnader ---------- */
  // färger efter foton: rött tegel med ljusa stenband, nästan svarta kopparspiror med guldstjärnor, mörkgrå tak, små ärggröna avtäckningar
  const BRICK = '#ab4a2d', BRICK2 = '#b9552f', STONE = '#dccfb0', DARK = '#26312e', ROOF = '#3a3e45', CU = '#5fa894', CU2 = '#549a86', GLASS = '#3d3050', GOLD = '#e7c35a';
  function cathedral(M, cx, cz, y0) {
    const X = x => cx + x, Z = z => cz + z;
    // långhus x -44,5…20 och kor 20…46: mittskepp 13 m brett (väggar 28 m), sidoskepp 16 m höga
    M.box(X(.75), y0, Z(0), 90.5, 28, 13, BRICK, 0, 1);
    for (const s of [-1, 1]) M.box(X(.75), y0, Z(s * 10.5), 90.5, 16, 8, BRICK2, 0, 2);
    M.box(X(.75), y0 + 27.2, Z(0), 91, .9, 13.6, STONE, 0, 1);                          // takfoten
    gable(M, X(-44.5), X(46), Z(-6.5), Z(6.5), y0 + 28, y0 + 45, ROOF, true, .6);
    for (const s of [-1, 1]) q(M, [X(-44.5), y0 + 16, Z(s * 14.6)], [X(46), y0 + 16, Z(s * 14.6)], [X(46), y0 + 22, Z(s * 6.5)], [X(-44.5), y0 + 22, Z(s * 6.5)], ROOF, 0, [0, 1, s]);
    // tvärskepp med rosfönster i norr och "Stora glas" i söder
    M.box(X(2), y0, Z(0), 14, 28, 45, BRICK, 0, 3); gable(M, X(-5), X(9), Z(-22.5), Z(22.5), y0 + 28, y0 + 45, ROOF, false, .6, BRICK);
    rose(M, [X(2), y0 + 31, Z(-22.6)], [0, 0, -1], 3.7);
    gwin(M, [X(2), y0 + 9, Z(22.6)], [0, 0, 1], [1, 0, 0], 6, 14, GLASS, 2);
    // koret: halv åttkant med kapellkrans
    const apse = 8; for (let k = 0; k < apse; k++) { const a0 = -PI / 2 + k / apse * PI, a1 = -PI / 2 + (k + 1) / apse * PI, p0 = [X(46) + Math.cos(a0) * 6.5, y0, Z(0) + Math.sin(a0) * 6.5], p1 = [X(46) + Math.cos(a1) * 6.5, y0, Z(0) + Math.sin(a1) * 6.5], n = [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)];
      q(M, p0, p1, V.add(p1, [0, 28, 0]), V.add(p0, [0, 28, 0]), BRICK, 0, n); t3(M, V.add(p0, [0, 28, 0]), V.add(p1, [0, 28, 0]), [X(46), y0 + 45, Z(0)], ROOF, 0, [n[0], 1, n[2]]);
      gwin(M, [(p0[0] + p1[0]) / 2, y0 + 16, (p0[2] + p1[2]) / 2], n, V.norm(V.sub(p1, p0)), 1.6, 9, GLASS, 2);
      const r2 = 14.5, c0 = [X(46) + Math.cos(a0) * r2, y0, Z(0) + Math.sin(a0) * r2], c1 = [X(46) + Math.cos(a1) * r2, y0, Z(0) + Math.sin(a1) * r2];
      q(M, c0, c1, V.add(c1, [0, 14, 0]), V.add(c0, [0, 14, 0]), BRICK2, 0, n); q(M, V.add(c0, [0, 14, 0]), V.add(c1, [0, 14, 0]), V.add(p1, [0, 19, 0]), V.add(p0, [0, 19, 0]), ROOF, 0, [n[0], 1, n[2]]); }
    // strävpelare med ärggröna avtäckningar och strävbågar längs sidorna (tätt, som på fotona)
    for (let x = -40; x <= 42; x += 8.2) { if (Math.abs(x - 2) < 9) continue; for (const s of [-1, 1]) {
      M.box(X(x), y0, Z(s * 16.2), 2.2, 21, 2.6, BRICK2, 0, 4); M.box(X(x), y0 + 13, Z(s * 16.2), 2.5, .5, 2.9, STONE, 0, 4); M.cone([X(x), y0 + 21, Z(s * 16.2)], 4.5, 1.3, CU, 5, 4, 4);
      M.tube([X(x), y0 + 19.5, Z(s * 15.4)], [X(x), y0 + 25.5, Z(s * 6.9)], .7, .6, BRICK2, 0, 0, 5); M.tube([X(x), y0 + 20.4, Z(s * 15.4)], [X(x), y0 + 26.4, Z(s * 6.9)], .35, .3, CU2, 0, 0, 4);
      gwin(M, [X(x + 4.1), y0 + 4, Z(s * 14.6)], [0, 0, s], [1, 0, 0], 2.6, 8.5, GLASS, 2); gwin(M, [X(x + 4.1), y0 + 18.5, Z(s * 6.5)], [0, 0, s], [1, 0, 0], 2.4, 6.5, GLASS, 2); } }
    // takryttaren (79 m): mörk, med en öppen lanternin
    M.box(X(2), y0 + 41, Z(0), 4.4, 6, 4.4, DARK, 5, 5); for (const [dx, dz] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) M.tube([X(2) + dx, y0 + 47, Z(0) + dz], [X(2) + dx, y0 + 53, Z(0) + dz], .35, .35, DARK, 5, 0, 5);
    M.tube([X(2), y0 + 47, Z(0)], [X(2), y0 + 53, Z(0)], 1.2, 1.2, '#ffcf8a', 2, 0, 6); spire(M, X(2), y0 + 53, Z(0), 2.8, 77 - 53, DARK, true); cross(M, X(2), y0 + 77, Z(0), 2.2);
    obB(X(-44.5), X(61), y0, y0 + 47, Z(-16.6), Z(16.6), 'kyrkan'); obB(X(-5.8), X(9.8), y0, y0 + 47, Z(-23.2), Z(23.2), 'tvärskeppet');
    obC(X(2), Z(0), y0 + 40, y0 + 80, 3.4, .5, 'takryttaren'); obB(X(-59.6), X(-50.4), y0, y0 + 50, Z(-4.2), Z(4.2), 'västfasaden');
    // västfasaden mellan tornen: portal med vit gavel, rosfönster (7,5 m), arkadgalleri och liten gavel med treklöver
    M.box(X(-55), y0, Z(0), 9, 44, 8.2, BRICK, 0, 7);
    t3(M, [X(-59.5), y0 + 44, Z(-4.1)], [X(-59.5), y0 + 44, Z(4.1)], [X(-59.5), y0 + 50, Z(0)], BRICK, 0, [-1, 0, 0]); disc(M, [X(-59.65), y0 + 46.3, Z(0)], [-1, 0, 0], 1.2, STONE, 0, 12);
    q(M, [X(-59.5), y0 + 44, Z(-4.1)], [X(-50.5), y0 + 44, Z(-4.1)], [X(-50.5), y0 + 50, Z(0)], [X(-59.5), y0 + 50, Z(0)], ROOF, 0, [0, 1, -1]); q(M, [X(-59.5), y0 + 44, Z(4.1)], [X(-50.5), y0 + 44, Z(4.1)], [X(-50.5), y0 + 50, Z(0)], [X(-59.5), y0 + 50, Z(0)], ROOF, 0, [0, 1, 1]);
    rose(M, [X(-59.65), y0 + 26, Z(0)], [-1, 0, 0], 3.75);
    for (let k = -2; k <= 2; k++) gwin(M, [X(-59.6), y0 + 35, Z(k * 1.5)], [-1, 0, 0], [0, 0, 1], 1.1, 4.2, STONE, 0);      // arkadgalleriet
    M.box(X(-59.4), y0 + 34.6, Z(0), .5, .6, 8.2, STONE, 0, 7);
    gwin(M, [X(-59.6), y0, Z(0)], [-1, 0, 0], [0, 0, 1], 4.2, 9, '#2a1a14', 0);
    t3(M, [X(-59.8), y0 + 9, Z(-3.4)], [X(-59.8), y0 + 9, Z(3.4)], [X(-59.8), y0 + 17, Z(0)], STONE, 0, [-1, 0, 0]);        // portalens vita gavel
    // västtornen: 15 × 14 m murverk till 62 m med stenband, ljudöppningar, urtavla, mörka spiror med guldstjärnor till 118,7 m
    for (const s of [-1, 1]) { const tz = Z(s * 11.1), tx = X(-52);
      M.box(tx, y0, tz, 15, 62, 14, BRICK, 0, 8 + s); obB(tx - 8.9, tx + 8.9, y0, y0 + 69.5, tz - 8.4, tz + 8.4, 'tornet'); obC(tx, tz, y0 + 62, y0 + 123, 7.6, .4, 'spiran');
      for (const yb of [14, 30, 41, 51]) M.box(tx, y0 + yb, tz, 15.5, .7, 14.5, STONE, 0, 12);
      for (const [dx, dz] of [[-7.5, -7], [7.5, -7], [-7.5, 7], [7.5, 7]]) { M.box(tx + dx, y0, tz + dz, 2.6, 46, 2.6, BRICK2, 0, 9); for (const yb of [16, 31, 46]) M.cone([tx + dx, y0 + yb, tz + dz], 1.2, 1.7, CU, 5, 9, 4);
        M.box(tx + dx, y0 + 46, tz + dz, 1.8, 12, 1.8, BRICK2, 0, 9); M.cone([tx + dx, y0 + 62.5, tz + dz], 7, 1.1, DARK, 5, 9, 4); }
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
    M.box(cx, y0, cz, 30, 20, 86, F, 3, 21); gable(M, cx - 15, cx + 15, cz - 43, cz + 43, y0 + 20, y0 + 29, R, false, .8, F);
    M.box(cx + 4, y0, cz, 30, 25, 26, F, 3, 22); gable(M, cx - 11, cx + 19, cz - 13, cz + 13, y0 + 25, y0 + 32, R, true, .6, F);
    for (let k = -2; k <= 2; k++) M.tube([cx + 20.5, y0 + 2, cz + k * 4.2], [cx + 20.5, y0 + 16, cz + k * 4.2], .75, .65, '#e2d4b0', 0, 0, 8);
    M.box(cx + 20.5, y0 + 16, cz, 2.4, 2.4, 21, F, 0, 23); t3(M, [cx + 21.7, y0 + 18.4, cz - 10.5], [cx + 21.7, y0 + 18.4, cz + 10.5], [cx + 21.7, y0 + 24, cz], '#e9dcbd', 0, [1, 0, 0]);
    M.box(cx + 21, y0, cz, 6, 2, 24, '#c8bfa8', 0, 24);   // trappan
  }
  function gustavianum(M, cx, cz, y0) {   // 1600-talshuset med den åttkantiga ärggröna kupolen och lanterninen (ljus fasad, svart tak)
    obB(cx - 15.4, cx + 15.4, y0, y0 + 38, cz - 9.4, cz + 9.4, 'gustavianum'); M.box(cx, y0, cz, 30, 16, 18, '#efe5cf', 3, 31); hip(M, cx, cz, 30.8, 18.8, y0 + 16, 6, '#2f3237');
    const r = 5.2; M.tube([cx, y0 + 19, cz], [cx, y0 + 24, cz], r, r, '#2f3237', 5, 0, 8); M.tube([cx, y0 + 23.6, cz], [cx, y0 + 24.4, cz], r + .5, r + .5, CU2, 5, 0, 8);
    M.ellip([cx, y0 + 24.4, cz], [r * 1.12, 6.6, r * 1.12], CU, 5, 32, 8); M.tube([cx, y0 + 30.6, cz], [cx, y0 + 33.5, cz], 1.4, 1.2, CU2, 5, 0, 8); M.ellip([cx, y0 + 33.6, cz], [1.6, 2, 1.6], CU, 5, 33, 8); M.sphere([cx, y0 + 36, cz], .55, GOLD, 5, 34, 6);
  }
  // Uppsala slott efter fotona: lång laxrosa länga med ljust plåttak och mörka skorstenar, två höga runda torn med mörka kupoler och knopp
  function castle(M, cx, z0, z1, y0) {
    const P = '#eca88c', R = '#8f949b', mid = (z0 + z1) / 2, len = z1 - z0;
    obB(cx - 10.8, cx + 12.8, y0, y0 + 34, z0 - .8, z1 + .8, 'slottet'); obB(cx - 55.7, cx - 8.3, y0, y0 + 29, z1 - 15.7, z1 + 3.7, 'södra flygeln');
    M.box(cx, y0 - 3, mid, 20.6, 3.2, len, '#efe6da', 0, 40);                                       // ljus sockel
    M.box(cx, y0, mid, 20, 23, len, P, 3, 41); hip(M, cx, mid, 21.2, len + 1.2, y0 + 23, 8, R);
    for (let z = z0 + 8; z < z1 - 4; z += 13) for (const dx of [-4.5, 4.5]) { M.box(cx + dx, y0 + 26, z, 1.6, 6.5, 2.4, '#7a3b2e', 0, 47); M.box(cx + dx, y0 + 32.4, z, 2, .5, 2.8, '#5b5f66', 0, 47); }
    M.box(cx - 32, y0, z1 - 6, 46, 21, 18, P, 3, 43); hip(M, cx - 32, z1 - 6, 47.2, 19.2, y0 + 21, 7, R);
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
    M.tube([cx + 24, y0 - 3, cz + 18], [cx + 24, y0 + 9, cz + 18], 6, 6, S, 0, 0, 16);   // tornstump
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
    q(M, [X0, y0 + H4, cz + n0], [X1, y0 + H4, cz + n0], [X1, y0 + H4, cz + n1], [X0, y0 + H4, cz + n1], '#6b6f75', 0, [0, 1, 0]);
    q(M, [X0, y0 + H4, cz + n1], [X1, y0 + H4, cz + n1], [X1, y0 + H5, cz + n2], [X0, y0 + H5, cz + n2], '#e9ecef', 5, [0, 1, -1]);
    for (const x of [X0, X1]) t3(M, [x, y0 + H4, cz + n1], [x, y0 + H4, cz + n2], [x, y0 + H5, cz + n2], '#e4e7ea', 5, [x < cx ? -1 : 1, 0, 0]);
    // taket på den låga delen, takhus, entré med gul skylt och flaggor
    q(M, [X0, y0 + H4, Z0], [X1, y0 + H4, Z0], [X1, y0 + H4, Z1], [X0, y0 + H4, Z1], '#55595f', 0, [0, 1, 0]);
    M.box(cx + 8, y0 + H5, cz - 14, 22, 3, 16, '#6b7078', 5, 63);
    M.box(X0 - .9, y0 + H0 + .2, cz + 14, .3, .7, 16, '#ffd400', 2, 64);
    for (const dz of [8, 13, 18]) { M.tube([X0 - 8, y0, cz + dz], [X0 - 8, y0 + 12, cz + dz], .12, .1, '#d1d5db', 5, 0, 4); q(M, [X0 - 8, y0 + 11.8, cz + dz], [X0 - 8, y0 + 11.8, cz + dz + 2.6], [X0 - 8.6, y0 + 9.6, cz + dz + 2.4], [X0 - 8, y0 + 9.6, cz + dz], '#dc2626', 0, [-1, 0, 0]); }
  }
  function bridge(M, z, y0) { const x0 = RIV(z) - 30, x1 = RIV(z) + 30, S = '#9b938a'; obB(x0, x1, -4, y0 + 5, z - 6.5, z + 6.5, 'bron');
    M.box((x0 + x1) / 2, y0 + 2.2, z, x1 - x0, 1.4, 12, S, 0, 70); M.box((x0 + x1) / 2, y0 + 3.6, z - 5.6, x1 - x0, 1, .8, '#6f6860', 0, 71); M.box((x0 + x1) / 2, y0 + 3.6, z + 5.6, x1 - x0, 1, .8, '#6f6860', 0, 71);
    for (const s of [-1, 1]) for (let j = 0; j < 8; j++) { const a0 = PI * j / 8, a1 = PI * (j + 1) / 8, xc = RIV(z) + s * 7; M.tube([xc - 7 * Math.cos(a0), y0 - 3 + 5 * Math.sin(a0), z], [xc - 7 * Math.cos(a1), y0 - 3 + 5 * Math.sin(a1), z], 1.2, 1.2, S, 0, 0, 5); } }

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
  // flygturen: kamerans väg och blickpunkt (Catmull–Rom), längd i sekunder per sträcka
  const CAT = [-40, -150], CAS = [-165, 120, 285], UK = [252, -40];
  // raka sträckor har extra punkter så att kurvan inte svänger ut mot tornen eller väggarna
  const KEYS = [
    { p: [0, 640, 760], l: [0, 0, 0], d: 5, cap: 'Rackarberg · Uppsala' },
    { p: [-430, 175, -150], l: [-92, 100, -150], d: 4.5, cap: 'Domkyrkan · 118,7 m höga tornspiror' },
    { p: [-260, 104, -150], l: [-92, 92, -150], d: 2.6 },
    { p: [-160, 90, -150], l: [-92, 89, -150], d: 1.7 },
    { p: [-92, 88, -150], l: [0, 88, -150], d: 1.5, cap: 'Mellan tornen' },
    { p: [-28, 104, -150], l: [60, 104, -150], d: 1.9 },
    { p: [40, 122, -96], l: [-160, 60, 200], d: 3.6 },
    { p: [-60, 104, 150], l: [-165, 50, 270], d: 3.2, cap: 'Uppsala slott på Kasåsen' },
    { p: [-118, 104, 238], l: [-215, 20, 330], d: 2.9 },
    { p: [-238, 82, 368], l: [-218, 12, 322], d: 3.3, cap: 'Vasaborgen' },
    { p: [-80, 76, 372], l: [80, 40, 150], d: 3.2 },
    { p: [70, 50, 120], l: [110, 32, -24], d: 3.2 },
    { p: [110, 34, -24], l: [252, 31, -24], d: 2.2, cap: 'Uppsala Konsert & Kongress' },
    { p: [180, 31, -24], l: [252, 31, -24], d: 1.6 },
    { p: [252, 31, -24], l: [340, 41, -24], d: 1.6, cap: 'Genom passagen' },
    { p: [296, 33, -24], l: [400, 60, -24], d: 1.1 },
    { p: [338, 58, -24], l: [420, 160, -24], d: 1.6 },
    { p: [400, 180, -20], l: [380, 620, 60], d: 3.6, cap: 'Upp i skyn' },
    { p: [300, 520, 220], l: [80, 260, 120], d: 4 },
    { p: [180, 760, 660], l: [0, 0, 0], d: 5 }
  ];
  const DUR = KEYS.slice(0, -1).reduce((a, k) => a + k.d, 0);
  const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3_ = t2 * t; return [0, 1, 2].map(i => .5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3_)); };
  function flightAt(s) {
    s = Math.max(0, Math.min(DUR - 1e-3, s)); let i = 0; while (i < KEYS.length - 2 && s > KEYS[i].d) { s -= KEYS[i].d; i++; }
    const u = s / KEYS[i].d, K = j => KEYS[Math.max(0, Math.min(KEYS.length - 1, j))];
    return { p: cr(K(i - 1).p, K(i).p, K(i + 1).p, K(i + 2).p, u), l: cr(K(i - 1).l, K(i).l, K(i + 1).l, K(i + 2).l, u), i };
  }
  let hs3 = null, hsGid = null, hsT = {}, flyT0 = 0, orbit = { a: .25, e: .62, r: 1050, auto: true, last: 0, tgt: [0, 10, 0], follow: false }, curCap = '', capEl = null, tokAnim = {}, tNow = 0;

  SC.rack3d = (opt) => {
    const sun = (() => { const az = -68 * PI / 180, el = 17 * PI / 180; return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]; })();
    const cfg = { fov: 58, eye: [0, 640, 760], look: [0, 0, 0], light: sun, skyLight: sun, lightC: [1.05, .74, .52], ambSky: [.26, .24, .36], ambGnd: [.1, .08, .1],
      top: [.07, .09, .26], hor: [.86, .52, .46], gnd: [.42, .3, .32], glowC: [1, .55, .32], stars: .35, moon: sun, moonC: [1, .86, .6], moonR: .035,
      cl: [1, 1.2, .012, .34], clC: [.98, .72, .66], fogC: [.62, .46, .52], haze: [.95, .55, .3], fog: [.00055, .0018, 0, .9], em: 1.5, glowK: 1.1, bloom: 1, grade: [1.04, .96, 1.08, .55], skyRes: .45, skyEvery: 1,
      shadow: { c: [0, 0, 0], r: 560, res: 2048 } };
    return { cfg, tex: opt.tex || null, defs: ['MOON', 'SUNDISC', 'CLOUDS', 'SHADOW'].concat(opt.tex ? ['TEX0'] : []),
      water: { y: 0, deep: [.03, .08, .2], wv: [.035, .14, .003, 0], ext: [-360, 360, -360, 360] },
      statics(M, L) {
        OB.length = 0;
        // bordet, ramen och spelplanens rutor (bilden på ovansidan)
        M.box(0, -40, 0, 6000, .5, 6000, '#a77c58', 8, 1);
        M.box(0, -14, 0, 1000, 7, 1000, '#efe6cf', 0, 2);                       // ovansidan på -7: under åbotten (-3,2) och vattnet (0)
        for (const [x, z, w, d] of [[0, -507, 1028, 14], [0, 507, 1028, 14], [-507, 0, 14, 1000], [507, 0, 14, 1000]]) M.box(x, -14, z, w, 20, d, '#7c4a1e', 8, 3);
        const top = (x0, x1, z0, z1) => { const uv = (x, z) => [(x + 500) / 1000, (z + 500) / 1000, 0], y = 2.02, m = opt.tex ? 10 : 0, cA = opt.tex ? null : '#f6f0df';
          const v = (x, z) => M.v([x, y, z], [0, 1, 0], cA ? C(cA) : uv(x, z), m, 0);
          const step = 50; for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) { const xa = x, xb = Math.min(x1, x + step), za = z, zb = Math.min(z1, z + step); M.need(6); v(xa, za); v(xa, zb); v(xb, zb); v(xa, za); v(xb, zb); v(xb, za); } };
        top(-500, 500, -500, -360); top(-500, 500, 360, 500); top(-500, -360, -360, 360); top(360, 500, -360, 360);
        // staden i mitten
        WGL.terrain(M, -360, 360, -360, 360, 144, 144, H, paint);
        // kajer i sten längs ån (raka kanter mot vattnet)
        for (let z = -360; z < 360; z += 4) { const z1 = Math.min(360, z + 4), a0 = RIV(z), a1 = RIV(z1);
          for (const sd of [-1, 1]) { const x0 = a0 + sd * 13, x1 = a1 + sd * 13, n = [-sd, 0, 0];
            q(M, [x0, -3.5, z], [x1, -3.5, z1], [x1, 2.3, z1], [x0, 2.3, z], '#8d877d', 0, n, 80);
            q(M, [x0, 2.3, z], [x1, 2.3, z1], [x1 + sd * 13, 2.3, z1], [x0 + sd * 13, 2.3, z], '#a39c90', 0, [0, 1, 0], 81); } }
        for (const z of [-250, -60, 120, 260]) bridge(M, z, 0);
        cathedral(M, CAT[0], CAT[1], 2);
        universitet(M, -238, -150, 2);
        gustavianum(M, 6, -92, 2);
        const yc = 2 + HILL(CAS[0], (CAS[1] + CAS[2]) / 2); castle(M, CAS[0], CAS[1], CAS[2], yc);
        vasaborgen(M, -218, 322, 2 + HILL(-218, 322) - 1.5);
        ukk(M, UK[0], UK[1], 2);
        // kvarteren öster om ån: putsade hus i varma färger, gator emellan, Stora torget lämnas öppet
        const r = rng(23), FAS = ['#e9d8a6', '#f2c6a0', '#d9a88a', '#efe7d5', '#c9b48f', '#e6b8a2', '#f0d9b5', '#d4b79a'], TAK = ['#5a3a32', '#4b4f55', '#7a3e2e', '#3f444b'];
        for (let z = -334; z <= 334; z += 40) for (let x = 0; x <= 360; x += 46) {
          const bx = x + (r() - .5) * 3, bz = z + (r() - .5) * 3, w = 30 + r() * 8, d = 24 + r() * 6;
          if (bx - w / 2 < RIV(bz) + 34 || bx + w / 2 > 345) continue;
          if (Math.abs(bx - UK[0]) < 64 && Math.abs(bz - UK[1]) < 56) continue;
          if (Math.hypot(bx - 300, bz - 300) < 70) continue;
          if (Math.abs(bx - 150) < 34 && Math.abs(bz - 40) < 32) continue;
          if (Math.abs(bz - UK[1]) < 28) continue;                       // gatan där flygturen går fram till UKK
          const h = 12 + Math.floor(r() * 4) * 3.2; M.box(bx, 2, bz, w, h, d, FAS[Math.floor(r() * FAS.length)], 3, 100 + Math.floor(r() * 99)); obB(bx - w / 2 - 1, bx + w / 2 + 1, 0, 2 + h + 9, bz - d / 2 - 1, bz + d / 2 + 1, 'hus');
          if (r() < .55) hip(M, bx, bz, w + .8, d + .8, 2 + h, 5 + r() * 3, TAK[Math.floor(r() * TAK.length)]); else gable(M, bx - w / 2, bx + w / 2, bz - d / 2, bz + d / 2, 2 + h, 2 + h + 7, TAK[Math.floor(r() * TAK.length)], true, .6, FAS[0]);
        }
        // några hus väster om ån, söder om Domkyrkan
        for (const [x, z, w, d, h] of [[-30, -40, 36, 22, 14], [-110, -40, 30, 20, 13], [-200, -40, 36, 22, 15], [-250, -280, 40, 24, 14], [-150, -300, 34, 22, 12], [10, -300, 30, 22, 13]]) {
          M.box(x, 2, z, w, h, d, FAS[Math.floor(r() * FAS.length)], 3, 300 + x); hip(M, x, z, w + .8, d + .8, 2 + h, 6, TAK[1]); obB(x - w / 2 - 1, x + w / 2 + 1, 0, 2 + h + 7, z - d / 2 - 1, z + d / 2 + 1, 'hus'); }
        // träd: Odinslund, längs ån och på Kasåsen
        const busy = (x, z) => (Math.abs(x - CAT[0]) < 72 && Math.abs(z - CAT[1]) < 32) || (Math.abs(x + 238) < 22 && Math.abs(z + 150) < 48) || (Math.abs(x - CAS[0]) < 26 && z > CAS[1] - 20 && z < CAS[2] + 30) || (Math.abs(x + 218) < 30 && Math.abs(z - 322) < 24) || (Math.hypot(x + 300, z + 300) < 70) || (Math.abs(x - 6) < 20 && Math.abs(z + 92) < 14);
        const TC = [['#3f6b2e', '#4f7f36', '#355d29'], ['#5a7d2e', '#6b8f3a'], ['#2f5a33', '#3d6b3b']];
        for (let i = 0; i < 90; i++) { const x = -300 + r() * 230, z = 50 + r() * 300; if (HILL(x, z) < 4) continue;
          if (busy(x, z) || Math.abs(x) > 345 || Math.abs(z) > 345 || x > RIV(z) + 40) continue; WGL.blobTree(M, x, H(x, z) - .5, z, 10 + r() * 6, TC[i % 3], i); }
        // korthögarna och gatlyktor vid ån
        cardPile(M, -300, -300, 2, '#f59e0b', 'ch'); cardPile(M, 300, 300, 2, '#2563eb', 'cm'); obB(-334, -266, 0, 21, -322, -278, 'korten'); obB(266, 334, 0, 21, 278, 322, 'korten');
        for (let z = -320; z <= 320; z += 64) { const x = RIV(z) - 26; M.tube([x, 2, z], [x, 9, z], .3, .25, '#1f2937', 0, 0, 5); M.sphere([x, 9.4, z], .7, '#ffd9a0', 2, 0, 6); if (L.length < 9) L.push([[x, 9.4, z], [1, .75, .45], 2.2, .02]); }
      },
      update(t, D, PB, L, cam, st) {
        tNow = t; const g = (typeof G !== 'undefined' && G && G.kind === 'rack') ? G : null;
        // kajflocken över slottet: cirklar, svänger in och ut, slår med vingarna eller glider
        for (let i = 0; i < 22; i++) { const sp = .32 + (i % 5) * .035, ph = i * 2.39, rad = 34 + (i % 6) * 9 + Math.sin(t * .23 + i) * 10, a = t * sp * (i % 7 === 3 ? -1 : 1) + ph;
          const cxb = CAS[0] + Math.sin(t * .11 + i * .7) * 14, czb = (CAS[1] + CAS[2]) / 2 + 20 + Math.cos(t * .09 + i) * 30;
          const pos = [cxb + Math.cos(a) * rad, 76 + (i % 4) * 6 + Math.sin(t * .8 + i * 1.3) * 6, czb + Math.sin(a) * rad * 1.35];
          const dir = (i % 7 === 3 ? -1 : 1), yaw = Math.atan2(Math.cos(a) * rad * 1.35 * dir, -Math.sin(a) * rad * dir), glide = Math.sin(t * .9 + i * 1.7) > .35;
          jackdaw(D, pos, yaw, glide ? .12 + Math.sin(t * 2 + i) * .05 : Math.sin(t * 11 + i * 1.9) * .75, 3.6); }
        if (curCap === 'Uppsala slott på Kasåsen' && t - lastKja > .5 + Math.random() * 1.4) { lastKja = t; kja(); }
        for (const [z0, n, w] of FOAM) for (let i = 0; i < n; i++) { const ph = (i * .618 + t * .09) % 1, z = z0 - 10 + ph * 34, x = RIV(z) + Math.sin(i * 12.9898) * w * .5 + Math.sin(t * 1.3 + i) * .8, a = Math.sin(ph * PI);
          PB.add([x, .25 + (i % 3) * .1, z], [.95, .97, 1, .85 * a], 2.6 + (i % 4) * 1.1); }
        // kameran
        const s = t - flyT0; let cap = '';
        if (s < DUR) { const f = flightAt(s); st.S.cfg.eye = safe(f.p, 2.5); st.S.cfg.look = f.l; for (let k = f.i; k >= 0; k--) if (KEYS[k].cap) { cap = KEYS[k].cap; break; } orbit.last = t; }
        else { const dt = Math.min(.1, t - (orbit.last || t)); orbit.last = t; if (orbit.auto) orbit.a += .03 * dt;
          if (orbit.follow && g && tokAnim[g.cur] && tokAnim[g.cur].p) { const tp = tokAnim[g.cur].p, k = Math.min(1, dt * 2.5); orbit.tgt = [orbit.tgt[0] + (tp[0] - orbit.tgt[0]) * k, 10, orbit.tgt[2] + (tp[2] - orbit.tgt[2]) * k]; }
          const e = orbit.e, r = orbit.r, T = orbit.tgt; st.S.cfg.eye = safe([T[0] + Math.sin(orbit.a) * Math.cos(e) * r, T[1] + Math.sin(e) * r, T[2] + Math.cos(orbit.a) * Math.cos(e) * r], 1.5); st.S.cfg.look = T; }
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
          WGL.parts.put(D, tokMesh['k' + tki], [pos[0], pos[1] + hop + (turn ? 2 + Math.sin(t * 4) * 2 : 0), pos[2]], .6 + turn, 0, 0, 1.45);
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
    ov.innerHTML = `<div class="rbf3"></div><div class="rbfui"></div><div class="rbfcap"></div><button class="rbfx" aria-label="Stäng">✕</button>
      <div class="rbftools"><button data-rbf="again" aria-label="Flyg igen">🎬</button><button data-rbf="top" aria-label="Ovanifrån">⬆️</button><button data-rbf="follow" aria-label="Följ den som har turen">📍</button><button data-rbf="in" aria-label="Zooma in">＋</button><button data-rbf="out" aria-label="Zooma ut">－</button></div>
      <div class="rbfhint">Dra för att flytta · nyp för att zooma · två fingrar vrider</div><div class="rbfload">Bygger Uppsala i 3D …</div>`;
    document.body.appendChild(ov); document.body.classList.add('rbfly-on'); capEl = ov.querySelector('.rbfcap');
    const tex = await makeTex(); if (!ov) return;
    let okm = false; try { okm = WGL.mount(ov.querySelector('.rbf3'), 'rack3d', { tex, paused: () => false, onLost: () => close() }); } catch (e) { console.warn('rbfly', e); }
    ov.querySelector('.rbfload').remove();
    if (!okm) { toast('3D-vyn gick inte att starta på den här enheten'); close(); return; }
    flyT0 = .6; tokAnim = {}; orbit = { a: .25, e: .62, r: 1050, auto: true, last: 0, tgt: [0, 10, 0], follow: false };
    bindControls(ov.querySelector('.rbf3'));
    sync();
  }
  function endFlight() { if (tNow - flyT0 < DUR) flyT0 = tNow - DUR; orbit.auto = false; }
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
    if (v === 'again') { flyT0 = tNow; return; }
    endFlight();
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
  return { ok, open, close, sync, _keys: KEYS, _seek: s => { flyT0 = tNow - s; }, _dur: DUR, _check: check, _orbit: () => orbit };
})();

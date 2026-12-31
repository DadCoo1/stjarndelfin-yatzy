#!/usr/bin/env python3
"""Räknar fram tävlingsbackarna i slalomspelet ur uppmätta höjder (dev/backdata.js).  Version 1.0.0

Källor: Markhöjdmodell Nedladdning ©Lantmäteriet, bearbetad. CC BY 4.0 (rutorna m692_44 och m703_40, 1 m, SWEREF 99 TM).
        Pisternas linjer och ytor: © OpenStreetMap-bidragsgivare, ODbL (dev/pistdata.js).

    python3 tools/hojd/backar.py <mapp med m692_44.tif och m703_40.tif> dev/backdata.js

Varje backe får ett eget koordinatsystem: z = meter nedför längs en rät linje, vald så att pisten avviker så lite som
möjligt från den i sidled, x = meter åt höger när man tittar nedför. mitt = pistens mittlinje, halv = halva bredden, ytan = snöytans höjd i ett
rutnät (4 m). Marken jämnas ut lite, mest på pisten, eftersom snön och pistmaskinen gör det i verkligheten.
De sista metrarna före målet rätas banan ut så att mållinjen ligger tvärs över den.
Ytan sparas som skillnaden mot vad grannpunkterna förutsäger + 128 (0,05 m per steg), i base64.
"""
import base64, json, math, os, re, sys
import numpy as np
import rasterio
from rasterio.windows import Window
from scipy.ndimage import gaussian_filter, gaussian_filter1d

ORIGO = {'bj': (62.412179, 13.952442, 'm692_44.tif'), 'are': (63.40260, 13.07642, 'm703_40.tif')}
BACKAR = {  # område, start- och målhöjd i storslalom, pistens yta i pistdata (om den finns), halv bredd annars, utjämning av svängarna i tiotal meter, linjen uppifrån och ned
    'bj': ('bj', 778, 573, None, 27, 3, [(1477,-741),(1451,-799),(1402,-873),(1340,-891),(1139,-918),(1006,-958),(824,-1049),(745,-1075),(648,-1096),(473,-1107),(425,-1102),(284,-1061)]),
    'st': ('are', 604, 396, 'Störtloppet Lågzon', 26, 4, [(-626,-1529),(-647,-1527),(-664,-1498),(-668,-1402),(-684,-1333),(-765,-1201),(-771,-1160),(-733,-1090),(-790,-993),(-816,-887),(-827,-738),(-899,-563),(-938,-322),(-925,-225),(-885,-170),(-846,-95)]),
    'ga': ('are', 602, 396, 'Gästrappet', 27, 5, [(-569,-1465),(-530,-1354),(-517,-1276),(-489,-1206),(-432,-1133),(-425,-1103),(-434,-1078),(-528,-960),(-653,-893),(-691,-851),(-760,-712),(-814,-640),(-924,-244),(-921,-209),(-885,-165),(-846,-95)])}
UPP, NED, SIDA, STEG = 130, 330, 190, 4.0     # meter ovanför starten, nedanför målet och åt sidorna

a_, f_ = 6378137.0, 1/298.257222101; e_ = math.sqrt(f_*(2-f_)); n_ = f_/(2-f_); A_ = a_/(1+n_)*(1+n_**2/4+n_**4/64)
B_ = [n_/2-2*n_**2/3+5*n_**3/16, 13*n_**2/48-3*n_**3/5, 61*n_**3/240]
def sweref(lat, lon):
    p = np.radians(lat); l = np.radians(lon)-math.radians(15); t = np.sinh(np.arctanh(np.sin(p))-e_*np.arctanh(e_*np.sin(p))); xi = np.arctan2(t, np.cos(l)); et = np.arcsinh(np.sin(l)/np.hypot(t, np.cos(l)))
    N = xi+sum(B_[i]*np.sin(2*(i+1)*xi)*np.cosh(2*(i+1)*et) for i in range(3)); E = et+sum(B_[i]*np.cos(2*(i+1)*xi)*np.sinh(2*(i+1)*et) for i in range(3))
    return 500000+.9996*A_*E, .9996*A_*N

class Mark:
    """Markhöjden i ett utsnitt av rutan, med valfri utjämning. Koordinater som i pistdata.js."""
    def __init__(s, mapp, omr, x0, x1, z0, z1):
        s.la, s.lo, f = ORIGO[omr]
        with rasterio.open(os.path.join(mapp, f)) as d:
            b = d.bounds; E, N = s.en(np.array([x0, x1, x0, x1]), np.array([z0, z0, z1, z1])); p = 60
            c0, c1, r0, r1 = int(E.min()-b.left-p), int(E.max()-b.left+p), int(b.top-N.max()-p), int(b.top-N.min()+p)
            if min(c0, r0) < 0 or c1 > d.width or r1 > d.height: sys.exit('backen ligger utanför rutan')
            s.h = d.read(1, window=Window(c0, r0, c1-c0, r1-r0)).astype(np.float64); s.x, s.y = b.left+c0, b.top-r0
            if (s.h < -1000).any(): sys.exit('höjder saknas')
    def en(s, x, z): return sweref(s.la-np.asarray(z)/111412, s.lo+np.asarray(x)/(111320*math.cos(math.radians(s.la))))
    def at(s, x, z, h=None):
        h = s.h if h is None else h; E, N = s.en(x, z); c, r = E-s.x-.5, s.y-N-.5; i, j = np.floor(c).astype(int), np.floor(r).astype(int); u, v = c-i, r-j
        return (h[j, i]*(1-u)+h[j, i+1]*u)*(1-v)+(h[j+1, i]*(1-u)+h[j+1, i+1]*u)*v

def tat(P, st=2.0):
    P = np.array(P, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.arange(0, s[-1], st); return np.c_[np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])]

def ytor(namn):
    s = open(os.path.join(os.path.dirname(__file__), '../../dev/pistdata.js'), encoding='utf8').read(); return [np.array([list(map(int, q.split(','))) for q in m.split()], float) for m in re.findall(r'^A\|'+re.escape(namn)+r'\|\|([-\d, ]+)', s, re.M)]

def inne(P, x, z):
    c = np.zeros(x.shape, bool)
    for a, b in zip(P, np.roll(P, 1, axis=0)):
        k = (a[1] > z) != (b[1] > z); c ^= k & (x < (b[0]-a[0])*(z-a[1])/((b[1]-a[1]) or 1e-9)+a[0])
    return c

def packa(q):
    R = np.zeros_like(q); o = np.zeros(q.shape, np.uint8)
    for j in range(q.shape[0]):
        for i in range(q.shape[1]):
            p = R[j, i-1]+R[j-1, i]-R[j-1, i-1] if i and j else R[j, i-1] if i else R[j-1, i] if j else q[0, 0]; r = max(-128, min(127, q[j, i]-p)); R[j, i] = p+r; o[j, i] = r+128
    return o, np.abs(R-q).max()

def main(mapp, ut):
    out = {}
    for vid, (omr, hs, hm, yta, bredd, mjuk, P) in BACKAR.items():
        L = tat(P); L = np.c_[gaussian_filter1d(L[:, 0], 9, mode='nearest'), gaussian_filter1d(L[:, 1], 9, mode='nearest')]
        M = Mark(mapp, omr, L[:, 0].min()-600, L[:, 0].max()+600, L[:, 1].min()-600, L[:, 1].max()+600); fin, slat = gaussian_filter(M.h, 3), gaussian_filter(M.h, 9)
        h = M.at(L[:, 0], L[:, 1], slat); over = lambda v: next(i for i in range(1, len(h)) if h[i-1] >= v > h[i]); S, F = L[over(hs)], L[over(hm)]
        i0, i1 = over(hs), over(hm); g = np.gradient(gaussian_filter1d(L, mjuk*5, axis=0, mode='nearest'), axis=0)[max(0, i0-10):i1+1]; v = np.unwrap(np.arctan2(g[:, 1], g[:, 0])); v = (v.min()+v.max())/2   # riktningen mitt emellan ytterlägena
        d = np.array([math.cos(v), math.sin(v)]); r = np.array([-d[1], d[0]]); zfin = round(float((F-S)@d))+UPP              # z = 0 ligger UPP meter ovanför starten
        till = lambda q: ((q-F)@r, (q-F)@d+zfin); från = lambda x, z: (F[0]+r[0]*x+d[0]*(z-zfin), F[1]+r[1]*x+d[1]*(z-zfin))
        lx, lz = till(L); k = (lz > -60) & (np.arange(len(lz)) < i1+15); lx, lz = lx[k], lz[k]
        if (np.diff(lz) <= 0).any(): sys.exit(f'{vid}: linjen vänder uppför')
        Z = np.arange(-40, zfin+NED+1, 10.0); mitt = np.interp(Z, lz, lx); mitt = gaussian_filter1d(mitt, 1.6, mode='nearest')
        halv = np.full(Z.shape, float(bredd)); A = ytor(yta) if yta else []
        if A:                                                                                                          # bredden ur pistens verkliga yta
            X = np.arange(-90, 91, 1.0)
            for i, z in enumerate(Z):
                gx, gz = från(mitt[i]+X, np.full(X.shape, z)); m = np.zeros(X.shape, bool)
                for p in A: m |= inne(p, gx, gz)
                if m[90]:
                    a = b = 90
                    while a > 0 and m[a-1]: a -= 1
                    while b < 180 and m[b+1]: b += 1
                    halv[i] = (b-a)/2; mitt[i] += (X[a]+X[b])/2
        mitt = gaussian_filter1d(mitt, mjuk, mode='nearest')                                                                 # banan genar lite i svängarna, inne på pisten
        dm = np.gradient(mitt, 10.0)*np.clip((zfin+5-Z)/75, 0, 1)**1.0; j = int(np.argmin(np.abs(Z-(zfin-70)))); mitt[j:] = mitt[j]+np.r_[0, np.cumsum((dm[j:-1]+dm[j+1:])/2*10)]   # rakt mot mål
        halv = np.clip(gaussian_filter1d(np.clip(halv, 20, 40), 2, mode='nearest'), 21, 38); halv = np.maximum(halv, 21+15*np.clip((Z-(zfin-90))/80, 0, 1))   # målområdet är brett
        x0 = math.floor((mitt.min()-SIDA)/STEG)*STEG; nx = int(math.ceil((mitt.max()+SIDA-x0)/STEG))+1; z0 = -UPP; nz = int((zfin+NED-z0)/STEG)+1
        X, ZZ = np.meshgrid(x0+np.arange(nx)*STEG, z0+np.arange(nz)*STEG); gx, gz = från(X, ZZ); m = np.interp(ZZ, Z, mitt); b = np.interp(ZZ, Z, halv)
        w = np.clip(1-(np.abs(X-m)-b)/16, 0, 1); w = w*w*(3-2*w); y = M.at(gx, gz, fin)*(1-w)+M.at(gx, gz, slat)*w
        plan = w*np.clip((ZZ-(zfin+25))/40, 0, 1)                                                                        # bakom målet: högar och diken jämnas till ett målområde
        y = y*(1-plan)+M.at(gx, gz, gaussian_filter(M.h, 22))*plan
        q = np.rint(y*20).astype(int); o, fel = packa(q)
        prof = np.array([np.interp(mitt[i], X[0], y[int(np.clip((z-z0)/STEG, 0, nz-1))]) for i, z in enumerate(Z)]); lut = -np.gradient(prof, 10.0)
        i0, i1 = int((UPP+40)/10), int((zfin+40)/10); pf = np.interp(zfin, Z, prof); sl = next(z for z in np.arange(zfin, 0, -1.0) if np.interp(z, Z, prof) >= hs)
        print(f'{vid}: storslalomstart {hs} m vid z={sl:.0f}, mål {pf:.1f} m vid z={zfin}, lutning {lut[i0:i1].min()*100:.0f}-{lut[i0:i1].max()*100:.0f} %, i snitt {(hs-pf)/(zfin-sl)*100:.0f} %, mittlinjen {mitt[i0:i1].min():.0f}..{mitt[i0:i1].max():.0f} m, svänger högst {np.abs(np.gradient(mitt, 10.0))[i0:i1].max():.2f}, bredd {2*halv[i0:i1].min():.0f}-{2*halv[i0:i1].max():.0f} m, rutnät {nx}x{nz}, packfel {fel/20:.2f} m')
        out[vid] = dict(omr=omr, mal=[round(float(v), 2) for v in F], d=[round(float(v), 6) for v in d], zFin=zfin, z=[-40, 10], mitt=[round(float(v), 1) for v in mitt], halv=[round(float(v), 1) for v in halv], x0=x0, z0=z0, nx=nx, nz=nz, steg=STEG, q0=int(q[0, 0]), yta=base64.b64encode(o.tobytes()).decode())
    s = ("/* =====================================================================\n   backdata.js – tävlingsbackarnas verkliga form, framräknad av tools/hojd/backar.py. Ändra inte för hand.\n"
         "   Höjder: Markhöjdmodell Nedladdning ©Lantmäteriet, bearbetad. CC BY 4.0.\n   Linjer och bredder: © OpenStreetMap-bidragsgivare, ODbL.\n"
         "   mal: målets plats i pistdata.js koordinater, d: riktningen nedför, mitt/halv: var 10:e meter från z[0], yta: höjder i 0,05 m\n   ===================================================================== */\n'use strict';\nconst BACKDATA = {\n"
         + ',\n'.join(f'  {k}: '+json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in out.items()) + '\n};\n')
    open(ut, 'w', encoding='utf8').write(s); print(ut, len(s)//1024, 'kB')

if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(*sys.argv[1:])

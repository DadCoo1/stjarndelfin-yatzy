#!/usr/bin/env python3
"""Packar uppmätta höjder till slalomspelets 3D-pistkarta (dev/hojd-bj.bin och dev/hojd-are.bin).  Version 1.2.0

Källa: Markhöjdmodell Nedladdning ©Lantmäteriet, bearbetad. CC BY 4.0.
https://creativecommons.org/licenses/by/4.0/deed.sv
Källhänvisningen måste följa med filen och visas i spelet.

Indata är höjdplattor i Terrarium-format (512 px, WebP): höjd = R*256 + G + B/256 - 32768 meter,
Björnrike: nivå 12 (9 m) närmast och nivå 8 (141 m) för fjällen runt omkring. Åre: ruta m703_40.tif (1 m, SWEREF 99 TM) närmast, nivå 8 runt omkring.

    python3 tools/hojd/hojddata.py bj  <mapp med plattor {z}/{x}/{y}.webp> dev/hojd-bj.bin
    python3 tools/hojd/hojddata.py are <mapp med plattor {z}/{x}/{y}.webp> dev/hojd-are.bin <mapp med m703_40.tif>

Filen: "FK1\\n", antal lager (uint8), och för varje lager
    nx, nz, första höjden i steg, 0 (uint16), x0, z0, steg, lägsta höjd, höjdsteg (float32), längd på vattendelen (uint32),
    nx*nz byte höjder, vattendelen.
Koordinater: meter öster (x) och söder (z) om en dalstation: Grizzly Express i Björnrike, Kabinbanan i Åre.
Höjderna sparas som skillnaden mot vad grannpunkterna förutsäger (vänster + ovanför - snett ovanför) + 128.
Vattnet är löplängder (uint16) som växlar mellan land och vatten, med början på land.
"""
import math, os, struct, sys
import numpy as np
from PIL import Image

MY = 111412.0
AREAS = {  # dalstationens läge, och lagren: nivå, x0, z0, nx, nz, steg, höjdsteg, minsta sjö i rutor
    'bj': (62.412179, 13.952442, [(12, -3000, -3400, 576, 512, 12.0, .25, 60), (8, -28000, -28000, 320, 250, 175.0, 2.0, 9)]),
    'are': (63.40260, 13.07642, [('m703_40.tif', -3600, -5000, 560, 552, 12.0, .25, 60), (8, -20500, -16000, 243, 220, 200.0, 2.0, 9)])}

def dem(root, z, LAT, LON):
    d = os.path.join(root, str(z)); xs = sorted(int(v) for v in os.listdir(d) if v.isdigit())
    ys = sorted({int(f.split('.')[0]) for x in xs for f in os.listdir(os.path.join(d, str(x)))})
    a = np.full(((ys[-1]-ys[0]+1)*512, (xs[-1]-xs[0]+1)*512), np.nan)
    for x in xs:
        for y in ys:
            p = os.path.join(d, str(x), f'{y}.webp')
            if not os.path.exists(p): continue
            t = np.asarray(Image.open(p).convert('RGB')).astype(np.float64)
            a[(y-ys[0])*512:(y-ys[0]+1)*512, (x-xs[0])*512:(x-xs[0]+1)*512] = t[..., 0]*256 + t[..., 1] + t[..., 2]/256 - 32768
    n = 2**z*512
    def at(x, zz):
        la = LAT - zz/MY; lo = LON + x/(111320*np.cos(np.radians(la)))
        X = (lo+180)/360*n - xs[0]*512 - .5; Y = (1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n - ys[0]*512 - .5
        i = np.clip(np.floor(X).astype(int), 1, a.shape[1]-3); j = np.clip(np.floor(Y).astype(int), 1, a.shape[0]-3); u, v = X-i, Y-j
        c = lambda t: (-.5*t+t*t-.5*t**3, 1-2.5*t*t+1.5*t**3, .5*t+2*t*t-1.5*t**3, -.5*t*t+.5*t**3)   # Catmull-Rom: mjuka ytor även ur glesa punkter
        U, V = c(u), c(v); return sum(V[n]*sum(U[m]*a[j+n-1, i+m-1] for m in range(4)) for n in range(4))
    return at

def tif(mapp, fil, LAT, LON):
    """1 m-rutan, utjämnad till ungefär samma täthet som rutnätet."""
    import rasterio; from scipy.ndimage import gaussian_filter; from backar import sweref
    with rasterio.open(os.path.join(mapp, fil)) as d: a = d.read(1, out_shape=(d.height//2, d.width//2), resampling=rasterio.enums.Resampling.average).astype(np.float32); b = d.bounds
    a[a < -1000] = np.nan; a = gaussian_filter(a, 2.2)
    def at(x, zz):
        E, N = sweref(LAT-zz/MY, LON+x/(111320*math.cos(math.radians(LAT)))); X, Y = (E-b.left)/2-.5, (b.top-N)/2-.5; i, j = np.floor(X).astype(int), np.floor(Y).astype(int); u, v = X-i, Y-j
        if i.min() < 0 or j.min() < 0 or i.max() > a.shape[1]-2 or j.max() > a.shape[0]-2: sys.exit('området går utanför rutan')
        return (a[j, i]*(1-u)+a[j, i+1]*u)*(1-v)+(a[j+1, i]*(1-u)+a[j+1, i+1]*u)*v
    return at

def water(h, cells):
    """Sammanhängande ytor med exakt samma höjd = sjöar."""
    f = np.zeros(h.shape, bool); f[1:-1, 1:-1] = (np.abs(h[1:-1, 1:-1]-h[1:-1, 2:]) < .02) & (np.abs(h[1:-1, 1:-1]-h[2:, 1:-1]) < .02) & (np.abs(h[1:-1, 1:-1]-h[:-2, 1:-1]) < .02) & (np.abs(h[1:-1, 1:-1]-h[1:-1, :-2]) < .02)
    out = np.zeros_like(f); seen = np.zeros_like(f)
    for j, i in np.argwhere(f):
        if seen[j, i]: continue
        st, comp = [(j, i)], []; seen[j, i] = True
        while st:
            a, b = st.pop(); comp.append((a, b))
            for c, d in ((a+1, b), (a-1, b), (a, b+1), (a, b-1)):
                if 0 <= c < f.shape[0] and 0 <= d < f.shape[1] and f[c, d] and not seen[c, d] and abs(h[c, d]-h[a, b]) < .02: seen[c, d] = True; st.append((c, d))
        if len(comp) >= cells:
            for a, b in comp: out[a, b] = True
    return out

def pack(h, step):
    lo = math.floor(h.min()); q = np.rint((h-lo)/step).astype(int); nz, nx = q.shape; R = np.zeros((nz, nx), int); out = np.zeros((nz, nx), np.uint8); worst = 0
    for j in range(nz):
        for i in range(nx):
            p = (R[j, i-1] + R[j-1, i] - R[j-1, i-1]) if i and j else R[j, i-1] if i else R[j-1, i] if j else q[0, 0]
            r = max(-128, min(127, q[j, i]-p)); R[j, i] = p+r; out[j, i] = r+128
    return lo, int(q[0, 0]), out, np.abs(R*step+lo-h)

def rle(m):
    runs, cur, n = [], False, 0
    for v in m.ravel():
        if v == cur and n < 65535: n += 1
        elif v == cur: runs += [n, 0]; n = 1
        else: runs.append(n); cur = v; n = 1
    return struct.pack(f'<{len(runs)+1}H', *runs, n)

def main(area, root, out, tm=None):
    la, lo, layers = AREAS[area]; parts, D = [], {}
    for z, x0, z0, nx, nz, s, hs, cells in layers:
        at = D.get(z) or D.setdefault(z, tif(tm, z, la, lo) if isinstance(z, str) else dem(root, z, la, lo)); X, Z = np.meshgrid(x0+np.arange(nx)*s, z0+np.arange(nz)*s); h = at(X, Z)
        if np.isnan(h).any(): sys.exit(f'nivå {z}: höjder saknas i området')
        w = rle(water(h, cells)); low, q0, b, e = pack(h, hs)
        print(f'nivå {z}: {nx}x{nz} punkter, {s:g} m, {h.min():.0f}-{h.max():.0f} m ö.h., fel i snitt {e.mean():.2f} m, högst {e.max():.1f} m, vatten {len(w)} byte')
        parts.append(struct.pack('<HHHH5fI', nx, nz, q0, 0, x0, z0, s, low, hs, len(w)) + b.tobytes() + w)
    with open(out, 'wb') as f: f.write(b'FK1\n' + bytes([len(parts)]) + b''.join(parts))
    print(out, os.path.getsize(out)//1024, 'kB')

if __name__ == '__main__':
    if len(sys.argv) not in (4, 5) or sys.argv[1] not in AREAS: sys.exit(__doc__)
    main(*sys.argv[1:])

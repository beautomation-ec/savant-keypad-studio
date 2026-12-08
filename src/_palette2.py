#!/usr/bin/env python3
"""Coloreado definitivo de los renders Savant.
El render se normaliza (percentiles 2–98 de luminancia del sujeto) y se remapea al
color del acabado conservando TODO el relieve: bordes, biseles, sombra del dial y
las líneas de las teclas. Funciona igual con fuentes claras y oscuras, así que un
solo método sirve para los 9 acabados."""
from PIL import Image
import numpy as np, os

BASE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = BASE + '/assets_src2', BASE + '/assets'
FIN = {'snow-white': (247,247,247), 'light-almond': (234,224,208), 'space-gray': (92,96,102),
       'black': (24,24,25), 'brushed-black': (43,45,47), 'brushed-aluminum': (212,215,217),
       'brushed-bronze': (110,88,68), 'brushed-brass': (197,168,105), 'nickel': (184,181,173)}
GEOS = ['asc2','asc4','asc5','echo6','echo4d','echo2','metro6','metro4d','metro2']
BG = (238,240,243)

def load(p):
    im = Image.open(p)
    if im.mode != 'RGB':
        im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, (255,255,255,255))
        bg.alpha_composite(im); im = bg.convert('RGB')
    return im

def subject(im, thr=8):
    a = np.array(im.convert('L')).astype(int)
    bgv = int(np.median(np.concatenate([a[:4,:].ravel(), a[-4:,:].ravel(), a[:,:4].ravel(), a[:,-4:].ravel()])))
    m = np.abs(a - bgv) > thr
    ys, xs = np.where(m)
    mk = np.zeros_like(m); mk[ys.min():ys.max()+1, xs.min():xs.max()+1] = True
    return mk

def recolor(im, rgb):
    a = np.array(im).astype(np.float64)
    L = a.mean(axis=2)
    mk = subject(im)
    lo, hi = np.percentile(L[mk], 2), np.percentile(L[mk], 98)
    Ln = np.clip((L - lo) / max(hi - lo, 1), 0, 1)
    t = np.array(rgb, dtype=np.float64)
    dark = t * 0.55
    light = np.clip(t * 1.06 + 22, 0, 255)
    col = dark[None,None,:] + (light - dark)[None,None,:] * Ln[...,None]
    out = np.zeros_like(a) + np.array(BG)
    m3 = mk[...,None].astype(np.float64)
    return Image.fromarray(np.clip(out*(1-m3) + col*m3, 0, 255).astype(np.uint8))

if __name__ == '__main__':
    for geo in GEOS:
        src = load(f'{SRC}/{geo}.png')
        for fin, rgb in FIN.items():
            recolor(src, rgb).save(f'{OUT}/p_{geo}_{fin}.webp', quality=90, method=5)
        print(f'{geo}: 9 acabados')

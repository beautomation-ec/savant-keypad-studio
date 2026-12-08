#!/usr/bin/env python3
"""Genera dist/index.html: un único archivo con las 81 imágenes incrustadas.
No requiere carpeta assets ni ningún otro fichero para funcionar."""
import base64, os, re, shutil, sys

SRC='index.html'; OUT='dist'
PLAYER = {}   # reproductor mínimo inyectado antes del bundle

html = open(SRC, encoding='utf-8').read()
files = sorted(os.listdir('assets'))
used, skipped, total = {}, [], 0

def mime(p):
    return 'image/webp' if p.endswith('.webp') else ('image/png' if p.endswith('.png') else 'image/jpeg')

for f in files:
    p = os.path.join('assets', f)
    raw = open(p,'rb').read()
    total += len(raw)
    used[f] = f'data:{mime(f)};base64,' + base64.b64encode(raw).decode('ascii')

# 1) páginas que usan assets/ por CSS o img estáticos
for f, uri in used.items():
    html = html.replace(f'assets/{f}', uri)

# 2) inyectar el mapa para productRender() → assetURL()
inject = ('<script>window.__ASSET_URI='
          + '{' + ','.join(f'{k!r}:"{v}"' for k,v in used.items()) + '};</script>\n')
html = html.replace('<script>', inject + '<script>', 1)

os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT,'index.html'),'w',encoding='utf-8').write(html)

missing = [f for f in re.findall(r'assets/[A-Za-z0-9_.\-]+', html)]
print(f'  imágenes incrustadas: {len(used)}  ({total/1024/1024:.2f} MB de origen)')
print(f'  index.html single-file: {os.path.getsize(OUT+"/index.html")/1024/1024:.2f} MB')
if missing: print('  ⚠ referencias assets/ sin resolver:', set(missing))
else: print('  ✅ sin referencias externas a assets/')

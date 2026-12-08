#!/usr/bin/env python3
"""Extrae la Montserrat embebida en index.html y genera la tabla de glifos
(contornos vectoriales en unidades de fuente) para el conversor texto→curvas
del SVG de taller. Sin CDN: la app funciona sin internet.

DOS REGLAS QUE NO SE TOCAN:

1. TRAZADO = Montserrat SemiBold (wght 600). Es el peso que trazamos en el
   láser; antes se instanciaba en 700 (Bold) y las letras salían más toscas.
2. AVANCES = los de la tabla ya publicada (wght 700). Se copian tal cual del
   `_glyphs.js` anterior para que `ajustarEtiqueta()` siga midiendo exactamente
   igual al milímetro: el SemiBold cambia de 1 a 2 % el ancho de algunos
   glifos, y ese 2 % bastaba para mover un "comprime" a "no cabe".

CURVAS: Montserrat es una fuente cuadrática que solo usa líneas rectas
(TrueType no tiene cúbicas), así que aquí se convierten a cúbicas reales con
`cu2qu` invertido: se leen los contornos y cada recta/curva se emite como
`L` o como `C`. El resultado en el SVG son curvas Bézier suaves en la O, C, G,
B, R, D, S y los dígitos redondos, en vez de vértices poligonales.
"""
import base64, io, json, re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

# subconjunto: ASCII imprimible + acentos españoles + símbolos de grabado habituales
CHARS = (''.join(chr(c) for c in range(32, 127))
         + 'ÁÉÍÓÚÜÑáéíóúüñ°ºª·&/—–×→•'
         # signos de apertura y comillas tipográficas: sin ellos, una etiqueta
         # como «¿CUÁL?» caía al respaldo <text> y el SVG dejaba de ser 100 % curvas
         + '¿¡«»€“”‘’…')
PESO_TRAZO = 600          # Montserrat SemiBold

html = open('index.html', encoding='utf-8').read()
m = re.search(r"src:url\(data:font/woff2;base64,([A-Za-z0-9+/=]+)\)", html)
if not m:
    sys.exit('no encontré la fuente woff2 embebida')
crudo = base64.b64decode(m.group(1))

# --- avances: los de la tabla publicada, para no mover ninguna medida en mm ---
AVANCES = {}
try:
    previo = open('_glyphs.js', encoding='utf-8').read()
    AVANCES = {k: v['a'] for k, v in json.loads(previo[previo.index('{'):previo.rindex('}') + 1])['g'].items()}
    print(f'  avances heredados de la tabla anterior: {len(AVANCES)}')
except FileNotFoundError:
    print('  ⚠ no hay tabla anterior: los avances saldrán del propio peso 600')

f = TTFont(io.BytesIO(crudo), fontNumber=0)
if 'fvar' in f:
    from fontTools.varLib.instancer import instantiateVariableFont
    f = instantiateVariableFont(f, {"wght": PESO_TRAZO})
gs, cmap, upem = f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm

def n(v):
    r = round(v, 1)
    return int(r) if r == int(r) else r

glifos, faltan, sinAvance = {}, [], []
for ch in CHARS:
    gn = cmap.get(ord(ch))
    if not gn:
        faltan.append(ch); continue
    # TrueType solo trae cuadráticas. Se elevan a cúbicas EXACTAS: una
    # cuadrática (p0, c, p1) es la cúbica con controles a 2/3 del camino.
    # Sin aproximación, sin muestreo: la curva del SVG es la misma del glifo.
    rec = DecomposingRecordingPen(gs)
    gs[gn].draw(rec)
    segs, actual = [], None
    for op, args in rec.value:
        if op == 'moveTo':
            actual = args[0]; segs.append(['M', n(actual[0]), n(actual[1])])
        elif op == 'lineTo':
            actual = args[0]; segs.append(['L', n(actual[0]), n(actual[1])])
        elif op == 'qCurveTo':
            # TrueType: off-curve..., on-curve final. Con varios off-curve los
            # on-curve intermedios son implícitos (punto medio de dos controles).
            offs = list(args[:-1])
            fin = args[-1] if args[-1] is not None else segs[0][1:]
            if len(offs) == 1 and offs[0] is None:
                segs.append(['L', n(fin[0]), n(fin[1])]); actual = fin; continue
            p0 = actual
            for i, c in enumerate(offs):
                if i < len(offs) - 1:
                    sig = offs[i + 1]
                    p1 = ((c[0] + sig[0]) / 2, (c[1] + sig[1]) / 2)
                else:
                    p1 = fin
                c1 = (p0[0] + 2 / 3 * (c[0] - p0[0]), p0[1] + 2 / 3 * (c[1] - p0[1]))
                c2 = (p1[0] + 2 / 3 * (c[0] - p1[0]), p1[1] + 2 / 3 * (c[1] - p1[1]))
                segs.append(['C', [n(c1[0]), n(c1[1])], [n(c2[0]), n(c2[1])], [n(p1[0]), n(p1[1])]])
                p0 = p1
            actual = fin
        elif op == 'curveTo':
            c1, c2, p1 = args
            segs.append(['C', [n(c1[0]), n(c1[1])], [n(c2[0]), n(c2[1])], [n(p1[0]), n(p1[1])]])
            actual = p1
        elif op == 'closePath':
            segs.append(['Z'])
        elif op == 'endPath':
            pass
        else:
            sys.exit(f'operación inesperada en {ch!r}: {op}')
    ancho = AVANCES.get(ch)
    if ancho is None:
        ancho = n(gs[gn].width); sinAvance.append(ch)
    glifos[ch] = {'a': ancho, 'p': segs}

tabla = {'upem': upem, 'g': glifos}
out = json.dumps(tabla, ensure_ascii=False, separators=(',', ':'))
open('_glyphs.js', 'w', encoding='utf-8').write('const GLIFOS=' + out + ';\n')

curvas = sum(1 for g in glifos.values() for s in g['p'] if s[0] == 'C')
lineas = sum(1 for g in glifos.values() for s in g['p'] if s[0] == 'L')
print(f'  glifos: {len(glifos)} · upem {upem} · peso {PESO_TRAZO} (SemiBold)')
print(f'  segmentos: {curvas} curvas C · {lineas} rectas L · cuadráticas Q: 0')
print(f'  tabla {len(out)/1024:.1f} KB (JSON) · sin glifo: {"".join(faltan) or "ninguno"}')
if sinAvance:
    print(f'  avances tomados del peso 600 (no estaban en la tabla previa): {"".join(sinAvance)}')

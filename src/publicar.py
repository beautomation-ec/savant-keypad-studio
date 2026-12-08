#!/usr/bin/env python3
"""Publica dist/index.html en GitHub a través de la función bea-publish de Supabase.

El contenido viaja en el cuerpo de la petición (base64), así que no depende
de que el archivo sea descargable desde Drive ni de ninguna herramienta de
tamaño limitado. Uso:

    python3 infra/publicar.py                 # publica el build actual
    python3 infra/publicar.py --estado        # muestra el último commit
    python3 infra/publicar.py --archivo X ... # publica otro archivo permitido
"""
import argparse, base64, json, os, pathlib, sys, urllib.request

FN = 'https://kcavsuditigfalenalgn.supabase.co/functions/v1/bea-publish'
TOKEN = os.environ.get('BEA_PUSH_TOKEN', 'PShP5WHAZ8Docw-j2KxZPQ8ELaz0XDFWFH5UOPUills')
RAIZ = pathlib.Path(__file__).resolve().parent.parent


def _mapa():
    """Qué archivos se pueden publicar y desde dónde se leen."""
    m = {'index.html': RAIZ / 'dist' / 'index.html',
         'vercel.json': RAIZ / 'dist' / 'vercel.json'}
    # código fuente -> src/ en el repositorio (la nube es la copia maestra)
    for p in sorted(RAIZ.glob('*.js')) + sorted(RAIZ.glob('*.py')) + sorted(RAIZ.glob('*.sql')):
        m['src/' + p.name] = p
    # los .sql viven en dos sitios y deben quedar idénticos: raíz y src/
    for p in sorted(RAIZ.glob('*.sql')):
        m[p.name] = p
    m['src/README.md'] = RAIZ / 'README.md'
    m['VERSIONES.md'] = RAIZ / 'VERSIONES.md'
    return m


PERMITIDOS = _mapa()


def llamar(payload=None, metodo='POST'):
    datos = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(FN + '?token=' + TOKEN, data=datos, method=metodo,
                                 headers={'content-type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return json.loads(e.read().decode())


def estado():
    r = llamar(metodo='GET')
    if r.get('ok'):
        print(f"repo ..... {r['repo']} · rama {r['branch']}")
        for c in r.get('commits', []):
            print(f"\n  {c['sha']} · {c['fecha'][:16]} · {c['mensaje'][:60]}")
            print(f"    descargar: {c['descargar']}")
    else:
        print('ERROR:', r.get('error'))
    return r


def publicar(archivos, mensaje):
    files = {}
    for nombre in archivos:
        p = PERMITIDOS.get(nombre)
        if not p or not p.exists():
            print(f'no existe o no permitido: {nombre}')
            return {'ok': False}
        raw = p.read_bytes()
        # Los .json se validan ANTES de empujar: un vercel.json roto tumba el
        # deploy de producción y Vercel manda alerta aunque el siguiente lo arregle.
        if nombre.endswith('.json'):
            try:
                datos = json.loads(raw.decode('utf-8'))
            except Exception as e:
                print(f'  ABORTADO · {nombre} no es JSON válido: {e}')
                return {'ok': False, 'error': f'{nombre} no es JSON válido'}
            if not isinstance(datos, dict) or len(raw) < 40:
                print(f'  ABORTADO · {nombre} parece un marcador de prueba ({len(raw)} bytes)')
                return {'ok': False, 'error': f'{nombre} parece contenido de prueba'}
        files[nombre] = {'content_b64': base64.b64encode(raw).decode()}
        print(f'  {nombre}: {len(raw):,} bytes')

    r = llamar({'files': files, 'message': mensaje})
    if r.get('ok'):
        print(f"\nCOMMIT OK · {r['commit']} · {r['mensaje']}")
        for a in r['archivos']:
            print(f"  {a['archivo']:14} {a['bytes']:>9,} bytes")
        b = r.get('respaldo') or {}
        if b:
            print(f"\nRESPALDOS · {r.get('respaldos','?')} en el historial")
            print(f"  NUEVO     {b.get('nuevo_sha','')[:8]}  {b.get('nuevo','')}")
            print(f"  ANTERIOR  {b.get('anterior_sha','')[:8]}  {b.get('anterior','')}")
            print(f"  ver el cambio       {b.get('ver_cambio','')}")
    else:
        print('ERROR:', r.get('error'))
    return r


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--estado', action='store_true')
    ap.add_argument('--archivo', nargs='*', default=['index.html'])
    ap.add_argument('--mensaje', default='Publicación automática · Savant Lighting Designer')
    a = ap.parse_args()
    if a.estado:
        estado()
    else:
        print(f'publicando en beautomation-ec/savant-keypad-studio ({a.mensaje}):')
        r = publicar(a.archivo, a.mensaje)
        sys.exit(0 if r.get('ok') else 1)

import re, sys, os
BASE_ = '/home/user/beautomation/'
os.chdir(BASE_)

idx  = open('index.html', encoding='utf-8').read()
app1 = open('app.js', encoding='utf-8').read()
app2 = open('app_2.js', encoding='utf-8').read()
app3 = open('app_3.js', encoding='utf-8').read()
render = open('_render.js', encoding='utf-8').read()

# --- 1. sustituir el bloque hardware antiguo (HW .. keypadSVG) por el nuevo motor
hw_new = open('_hw_new.js', encoding='utf-8').read()
MARK = '/* ---------------------------------------------------------------------\n   4. HARDWARE'
if MARK in app1:
    start = app1.index(MARK)
    app1 = app1[:start] + hw_new + '\n'
    print('app.js: motor sustituido')
else:
    raise SystemExit('ERROR: no se encontró el marcador del motor de hardware en app.js')

# --- 2. quitar el DOMContentLoaded duplicado de app_2 y poner uno solo al inicio
app2 = re.sub(r'\n?document\.addEventListener\(\s*[\'"]DOMContentLoaded[\'"]\s*,[^;]*?\}\s*\)\s*;?', '', app2, count=1)

app4 = open('app_4.js', encoding='utf-8').read() if os.path.exists('app_4.js') else ''
glyphs = open('_glyphs.js', encoding='utf-8').read() if os.path.exists('_glyphs.js') else ''

bundle = ("document.addEventListener('DOMContentLoaded', () => { boot(); });\n\n"
          + app1 + "\n" + render + "\n" + app2 + "\n" + app3
          + "\n/* ---- tabla de glifos (curvas del grabado) ---- */\n" + glyphs
          + "\n/* ---- módulo taller ---- */\n" + app4)

open('/tmp/bundle.js','w',encoding='utf-8').write(bundle)
print('bundle:', len(bundle), 'bytes')

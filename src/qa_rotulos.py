"""Verifica en modo «Bloques por keypad» que:
 · cada rótulo azul cabe dentro del ancho de su bloque (−1 mm)
 · ningún rótulo se solapa con el del bloque vecino
 · el encabezado y el subtítulo dicen el total real de botones
 · el SVG sigue con 0 <text> y 3 capas"""
import asyncio, re
from playwright.async_api import async_playwright

SETUP = """() => {
  S.projects=[{id:'p',name:'BYRON ESCOBAR · CASA'}]; S.currentProjectId='p';
  S.keypads=[
    {id:'a',project_id:'p',name:'KP 01 - MASTER',location:'INGRESO',series:'echo',btn_config:4,has_dial:true,color:'snow-white',labels:['MASTER','SAMMY','MUSIC','ALL OFF'],button_specs:{},position_order:1},
    {id:'b',project_id:'p',name:'KP 02 - SAMMY',location:'DORMITORIO',series:'echo',btn_config:4,has_dial:true,color:'snow-white',labels:['SAMMY\\nON','SAMMY\\nOFF','MASTER','ALL OFF'],button_specs:{},position_order:2},
    {id:'c',project_id:'p',name:'KP 03 - BANO',location:'SUITE',series:'echo',btn_config:4,has_dial:true,color:'snow-white',labels:['BANO','SAMMY','SAM &\\nMASTER','ALL OFF'],button_specs:{},position_order:3},
    {id:'d',project_id:'p',name:'KP 04 - UN NOMBRE LARGUISIMO DE VERDAD',location:'PASILLO',series:'metropolitan',btn_config:6,has_dial:false,color:'black',labels:['A','B','C','D','E','F'],button_specs:{},position_order:4}
  ];
}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/user/beautomation/dist/index.html')
        await pg.wait_for_timeout(2200)
        await pg.click('#btnLocalMode', timeout=5000); await pg.wait_for_timeout(1500)
        await pg.evaluate(SETUP)
        r = await pg.evaluate("""() => {
            /* se mide ANTES de convertir a curvas, que es donde aún hay <text> */
            const o = (typeof _buildLaserBase === 'function' ? _buildLaserBase : buildLaserSVG)
              ({layout:'block', plate:'auto', marks:true, ref:true});
            const svg = o.svg;
            const rects = [...svg.matchAll(/<rect x="([\\d.]+)" y="([\\d.]+)" width="([\\d.]+)" height="([\\d.]+)"[^>]*stroke-dasharray/g)]
              .map(m => ({x:+m[1], y:+m[2], w:+m[3], h:+m[4]}));
            const rot = [...svg.matchAll(/<text x="([\\d.]+)" y="([\\d.]+)"[^>]*font-size="([\\d.]+)"[^>]*>([^<]*)</g)]
              .map(m => ({x:+m[1], y:+m[2], fs:+m[3], txt:m[4]}));
            const med = rot.filter(t => /^\d\d · /.test(t.txt))
                           .map(t => ({...t, ancho: anchoEncabezadoMM(t.txt, t.fs)}));
            const cab = [...svg.matchAll(/<text x="[\\d.]+" y="[\\d.]+"[^>]*font-size="[\\d.]+"[^>]*>([^<]*)</g)].map(m=>m[1]);
            const fin = buildLaserSVG({layout:'block', plate:'auto', marks:true, ref:true});
            return {rects, rotulos: med, cab, stats:o.stats,
                    textos: (fin.svg.match(/<text\\b/g)||[]).length,
                    capas: [...fin.svg.matchAll(/id="([123]_[A-Z_0-9]+)"/g)].map(m=>m[1])};
        }""")
        print(f"lienzo {r['stats']['sheetW']} × {r['stats']['sheetH']} mm · {len(r['rects'])} bloques")
        print()
        print(f"{'rótulo':42}{'ancho':>8}{'bloque':>8}{'cabe':>7}  separación al vecino")
        malos = 0
        for i, rot in enumerate(r['rotulos']):
            if not rot['txt'].strip(): continue
            # bloque correspondiente: el más cercano por x
            bl = min(r['rects'], key=lambda b: abs(b['x'] - rot['x']) + abs(b['y'] + 2 - rot['y']) * 0.1) if r['rects'] else None
            if not bl: continue
            cabe = rot['ancho'] <= bl['w'] - 1 + 0.05
            sig = r['rotulos'][i+1] if i+1 < len(r['rotulos']) else None
            sep = None
            if sig and sig['txt'].strip() and abs(sig['y'] - rot['y']) < 0.5:
                sep = sig['x'] - (rot['x'] + rot['ancho'])
                if sep < 0: malos += 1
            print(f"{rot['txt'][:41]:42}{rot['ancho']:>8.2f}{bl['w']:>8.2f}{'sí' if cabe else 'NO':>7}  "
                  + ('—' if sep is None else f'{sep:+.2f} mm'))
            if not cabe: malos += 1
        print()
        for linea in r['cab'][:3]:
            print('cabecera:', linea[:100])
        print()
        print('0 <text> en el SVG       :', r['textos'] == 0, f"({r['textos']})")
        print('capas                    :', r['capas'])
        print('problemas de rótulo      :', malos)
        print('errores JS               :', errs or 'ninguno')
        await b.close()

asyncio.run(main())
